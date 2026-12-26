import { DatabaseSync } from 'node:sqlite'
import { expect, it } from 'vitest'
import { records, initialize } from '../../src/server/records.ts'
import type { Item } from '../../src/shared/inventory.ts'
it('preserves mixed inventory, stock, set links and shade coordinates across reorder and rollback', () => {
  const db = new DatabaseSync(':memory:')
  try {
    initialize(db)
    const photo = 'a'.repeat(64)
    db.prepare('INSERT INTO photos VALUES(?,?)').run(photo, Buffer.of(1))
    const store = records(db)
    const product: Item = {
      uid: '1'.repeat(32),
      brand: 'Test',
      kind: 'Eyeshadow',
      place: 'Drawer',
      backupCount: 2,
      refillCount: 1,
      archivedAt: 1000,
      photos: [
        { position: 0, src: '/photo/' + photo },
        { position: 1, src: '/photo/' + photo, whiteRef: '#888888' },
      ],
      shades: [
        { uid: '1'.repeat(32), n: 'A', c: '#112233', f: 'Satin', raw: '#112233', point: [4, 9], tier: 1 },
      ],
    }
    const fashion: Item = {
      uid: '2'.repeat(32),
      brand: 'Test',
      seasons: [],
      collection: 'fashion',
      kind: 'Clothing',
      setId: '3'.repeat(32),
      setName: 'Suit',
      size: 'M',
      material: 'Cotton',
      place: 'Hanger',
      photos: [],
      shades: [],
    }
    const input = [product, fashion]
    store.replace(input, 1)
    store.replace([fashion, product], 2)
    expect(store.items()).toEqual([fashion, product])
    expect(Object.values(store.revisions())).toEqual([1, 1])
    db.exec('BEGIN IMMEDIATE')
    try {
      expect(() =>
        store.replace([{ ...product, photos: [{ position: 0, src: '/photo/' + 'b'.repeat(64) }] }], 3),
      ).toThrow()
    } finally {
      db.exec('ROLLBACK')
    }
    expect(store.items()).toEqual([fashion, product])
    expect(store.revision()).toBe(2)
    store.replace([{ ...product, refillCount: 2 }, fashion], 3)
    expect(store.revisions()).toEqual({ [product.uid!]: 3, [fashion.uid!]: 1 })
    const linked = { ...fashion, uid: product.uid, photos: product.photos }
    store.replace([linked, { ...fashion, photos: product.photos }], 4)
    expect(() => store.replaceItem({ ...linked, setName: 'Different' }, 0, 5)).toThrow(
      'Inconsistent set name',
    )
    store.replaceItem({ ...linked, photos: [] }, 0, 5)
    expect(store.itemState(product.uid)).toMatchObject({ position: 0, revision: 5 })
    expect(db.prepare('SELECT id FROM photos').all()).toHaveLength(1)
    store.replaceItem(fashion, 1, 6)
    expect(db.prepare('SELECT id FROM photos').all()).toHaveLength(0)
    expect(store.items().map((p) => p.uid)).toEqual([product.uid, fashion.uid])
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  } finally {
    db.close()
  }
})

it('refuses unknown schemas without creating or changing tables', () => {
  const db = new DatabaseSync(':memory:')
  try {
    for (const version of [0, 1, 999]) {
      db.exec('PRAGMA user_version = ' + version)
      expect(() => records(db)).toThrow('Unsupported inventory schema')
      expect(db.prepare('SELECT name FROM sqlite_schema').all()).toEqual([])
    }
  } finally {
    db.close()
  }
})
