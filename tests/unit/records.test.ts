import { DatabaseSync } from 'node:sqlite'
import { expect, it } from 'vitest'
import { records } from '../../src/server/records.ts'
import type { Item } from '../../src/shared/inventory.ts'
it('preserves mixed inventory, stock, set links and shade coordinates across reorder and rollback', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('CREATE TABLE photos(id TEXT PRIMARY KEY)')
    const photo = 'a'.repeat(64)
    db.prepare('INSERT INTO photos VALUES(?)').run(photo)
    const store = records(db)
    const product: Item = {
      uid: '1'.repeat(32),
      brand: 'Test',
      kind: 'Eyeshadow',
      place: 'Drawer',
      backupCount: 2,
      refillCount: 1,
      archivedAt: 1000,
      cover: '',
      openPhoto: '/photo/' + photo,
      extraPhotos: [{ src: '/photo/' + photo, whiteRef: '#888888' }],
      shades: [{ n: 'A', c: '#112233', f: 'Satin', point: [4, 9], tier: 1 }],
    }
    const fashion: Item = {
      uid: '2'.repeat(32),
      brand: 'Test',
      collection: 'fashion',
      kind: 'Clothing',
      setId: '3'.repeat(32),
      setName: 'Suit',
      size: 'M',
      material: 'Cotton',
      place: 'Hanger',
      openPhoto: '',
      cover: '',
      shades: [],
    }
    const input = [product, fashion]
    store.replace(input, 1)
    store.replace([fashion, product], 2)
    expect(store.items()).toEqual([fashion, product])
    expect(Object.values(store.revisions())).toEqual([1, 1])
    db.exec('BEGIN IMMEDIATE')
    try {
      expect(() => store.replace([{ ...product, cover: '/photo/' + 'b'.repeat(64) }], 3)).toThrow()
    } finally {
      db.exec('ROLLBACK')
    }
    expect(store.items()).toEqual([fashion, product])
    expect(store.revision()).toBe(2)
    store.replace([{ ...product, refillCount: 2 }, fashion], 3)
    expect(store.revisions()).toEqual({ [product.uid!]: 3, [fashion.uid!]: 1 })
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  } finally {
    db.close()
  }
})
