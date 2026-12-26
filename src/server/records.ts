import { QueryBuilder } from 'drizzle-orm/sqlite-core'
import { products } from './schema.ts'
import { isDeepStrictEqual } from 'node:util'
import type { DatabaseSync } from 'node:sqlite'
import type { Item } from '../shared/inventory.ts'

export const schemaVersion = 2
export function initialize(db: DatabaseSync) {
  db.exec(`BEGIN IMMEDIATE;
 CREATE TABLE photos(id TEXT PRIMARY KEY, jpeg BLOB NOT NULL);
 CREATE TABLE hair_preferences(id INTEGER PRIMARY KEY, body TEXT NOT NULL);
 CREATE TABLE item_sets(id TEXT PRIMARY KEY, name TEXT NOT NULL);
 CREATE TABLE products(
 id TEXT PRIMARY KEY, position INTEGER NOT NULL, revision INTEGER NOT NULL,
 kind TEXT NOT NULL, brand TEXT NOT NULL, place TEXT NOT NULL,
 set_id TEXT REFERENCES item_sets(id), attributes TEXT NOT NULL);
 CREATE TABLE shades(
 product TEXT REFERENCES products(id) ON DELETE CASCADE, position INTEGER NOT NULL,
 colour TEXT NOT NULL, finish TEXT NOT NULL, attributes TEXT NOT NULL, PRIMARY KEY(product,position));
 CREATE TABLE stock(
 product TEXT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE, backups INTEGER, refills INTEGER);
 CREATE TABLE product_photos(
 product TEXT REFERENCES products(id) ON DELETE CASCADE, position INTEGER NOT NULL,
 photo TEXT NOT NULL REFERENCES photos(id), attributes TEXT NOT NULL, PRIMARY KEY(product,position));
 CREATE TABLE record_state(singleton INTEGER PRIMARY KEY CHECK(singleton=1), rev INTEGER NOT NULL);
 INSERT INTO record_state VALUES(1,0);
 PRAGMA user_version = ${schemaVersion};
 COMMIT;`)
}

export function records(db: DatabaseSync) {
  if (db.prepare('PRAGMA user_version').get()?.user_version !== schemaVersion)
    throw Error(
      'Unsupported inventory schema. Install the matching Data/inventory.sqlite before starting Auréa.',
    )
  const all = db.prepare(
    'SELECT p.*,s.name AS set_name,b.backups,b.refills FROM products p LEFT JOIN item_sets s ON p.set_id=s.id LEFT JOIN stock b ON p.id=b.product ORDER BY p.position',
  )
  const colours = db.prepare('SELECT * FROM shades ORDER BY product,position')
  const images = db.prepare('SELECT * FROM product_photos ORDER BY product,position')
  const revision = db.prepare('SELECT rev FROM record_state WHERE singleton=1')
  function read() {
    const byID = new Map<string, Item>()
    for (const r of all.all()) {
      const item = {
        ...JSON.parse(String(r.attributes)),
        uid: String(r.id),
        kind: r.kind,
        brand: r.brand,
        place: r.place,
        shades: [],
        photos: [],
      }
      if (r.set_id !== null) Object.assign(item, { setId: r.set_id, setName: r.set_name })
      if (r.backups !== null) item.backupCount = r.backups
      if (r.refills !== null) item.refillCount = r.refills
      byID.set(String(r.id), item)
    }
    for (const r of colours.all())
      byID
        .get(String(r.product))!
        .shades.push({ ...JSON.parse(String(r.attributes)), c: r.colour, f: r.finish })
    for (const r of images.all()) {
      const p = byID.get(String(r.product))!,
        src = '/photo/' + r.photo
      p.photos.push({ ...JSON.parse(String(r.attributes)), position: Number(r.position), src })
    }
    return byID
  }
  const remove = db.prepare('DELETE FROM products WHERE id=?')
  const move = db.prepare('UPDATE products SET position=? WHERE id=?')
  const set = db.prepare('INSERT INTO item_sets VALUES(?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name')
  const insert = db.prepare('INSERT INTO products VALUES(?,?,?,?,?,?,?,?)')
  const shade = db.prepare('INSERT INTO shades VALUES(?,?,?,?,?)')
  const stock = db.prepare('INSERT INTO stock VALUES(?,?,?)')
  const image = db.prepare('INSERT INTO product_photos VALUES(?,?,?,?)')

  function insertItem(item: Item, index: number, rev: number) {
    const { uid: id, kind, brand, place, shades, backupCount, refillCount, photos, ...attributes } = item
    const setID = item.collection === 'fashion' ? item.setId : undefined
    if (setID && item.collection === 'fashion') {
      set.run(setID, item.setName!)
      Reflect.deleteProperty(attributes, 'setId')
      Reflect.deleteProperty(attributes, 'setName')
    }
    insert.run(id, index, rev, kind, brand, place, setID ?? null, JSON.stringify(attributes))
    if (backupCount !== undefined || refillCount !== undefined)
      stock.run(id, backupCount ?? null, refillCount ?? null)
    shades.forEach(({ c, f, ...rest }, i) => shade.run(id, i, c, f, JSON.stringify(rest)))
    for (const { position, src, ...meta } of photos)
      image.run(id, position, src.slice(7), JSON.stringify(meta))
  }
  const position = db.prepare('SELECT position,revision FROM products WHERE id=?')
  const otherSet = db.prepare(
    'SELECT name FROM item_sets WHERE id=? AND EXISTS(SELECT 1 FROM products WHERE set_id=item_sets.id AND id<>?)',
  )
  const oldPhotos = db.prepare('SELECT photo FROM product_photos WHERE product=?')
  const dropPhoto = db.prepare(
    'DELETE FROM photos WHERE id=? AND NOT EXISTS(SELECT 1 FROM product_photos WHERE photo=photos.id)',
  )
  const cleanSets = db.prepare(
    'DELETE FROM item_sets WHERE NOT EXISTS(SELECT 1 FROM products WHERE set_id=item_sets.id)',
  )
  function replaceItem(item: Item, index: number, rev: number) {
    if (item.collection === 'fashion' && item.setId) {
      const shared = otherSet.get(item.setId, item.uid)
      if (shared && shared.name !== item.setName) throw Error('Inconsistent set name')
    }
    const old = oldPhotos.all(item.uid)
    remove.run(item.uid)
    insertItem(item, index, rev)
    cleanSets.run()
    const kept = new Set(item.photos.map((p) => p.src.slice(7)))
    for (const { photo } of old) if (!kept.has(String(photo))) dropPhoto.run(photo)
  }
  function replace(items: Item[], rev: number) {
    const previous = read()
    const positions = new Map([...previous.keys()].map((id, i) => [id, i]))
    items.forEach((item, index) => {
      const id = item.uid
      const old = previous.get(id)
      previous.delete(id)
      if (old && isDeepStrictEqual(old, item)) {
        if (positions.get(id) !== index) move.run(index, id)
        return
      }
      if (old) remove.run(id)
      insertItem(item, index, rev)
    })
    for (const id of previous.keys()) remove.run(id)
    cleanSets.run()
    db.prepare('INSERT OR REPLACE INTO record_state VALUES(1,?)').run(rev)
  }
  const stamps = db.prepare(
    new QueryBuilder().select({ id: products.id, revision: products.revision }).from(products).toSQL().sql,
  )
  return {
    items: () => [...read().values()],
    revision: () => {
      const rev = revision.get()?.rev
      if (typeof rev !== 'number') throw Error('Missing inventory revision')
      return rev
    },
    replace,
    replaceItem,
    itemState: (id: string) => position.get(id),
    revisions: () => Object.fromEntries(stamps.all().map((r) => [String(r.id), Number(r.revision)])),
  }
}
