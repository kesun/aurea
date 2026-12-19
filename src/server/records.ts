import { QueryBuilder } from 'drizzle-orm/sqlite-core'
import { products } from './schema.ts'
import { isDeepStrictEqual } from 'node:util'
import type { DatabaseSync } from 'node:sqlite'
import type { Item } from '../shared/inventory.ts'

// One revision number for a collection change, also stamped on each changed product.
// Migrated clients can compare individual stamps without rewriting unrelated rows.
export function records(db: DatabaseSync) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS item_sets(id TEXT PRIMARY KEY, name TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS products(
 id TEXT PRIMARY KEY, position INTEGER NOT NULL, revision INTEGER NOT NULL,
 kind TEXT NOT NULL, brand TEXT NOT NULL, place TEXT NOT NULL,
 set_id TEXT REFERENCES item_sets(id), attributes TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS shades(
 product TEXT REFERENCES products(id) ON DELETE CASCADE, position INTEGER NOT NULL,
 colour TEXT NOT NULL, finish TEXT NOT NULL, attributes TEXT NOT NULL, PRIMARY KEY(product,position));
 CREATE TABLE IF NOT EXISTS stock(
 product TEXT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE, backups INTEGER, refills INTEGER);
 CREATE TABLE IF NOT EXISTS product_photos(
 product TEXT REFERENCES products(id) ON DELETE CASCADE, position INTEGER NOT NULL,
 photo TEXT NOT NULL REFERENCES photos(id), attributes TEXT NOT NULL, PRIMARY KEY(product,position));
 CREATE TABLE IF NOT EXISTS record_state(singleton INTEGER PRIMARY KEY CHECK(singleton=1), rev INTEGER NOT NULL);
 `)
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
        kind: r.kind,
        brand: r.brand,
        place: r.place,
        shades: [],
        cover: '',
        openPhoto: '',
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
      if (r.position === -1) p.cover = src
      else if (r.position === 0) p.openPhoto = src
      else (p.extraPhotos ??= []).push({ ...JSON.parse(String(r.attributes)), src })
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
  function replace(items: Item[], rev: number) {
    const previous = read()
    const positions = new Map([...previous.keys()].map((id, i) => [id, i]))
    items.forEach((item, index) => {
      const id = item.uid ?? 'legacy-' + index
      const old = previous.get(id)
      previous.delete(id)
      if (old && isDeepStrictEqual(old, item)) {
        if (positions.get(id) !== index) move.run(index, id)
        return
      }
      if (old) remove.run(id)
      const {
        kind,
        brand,
        place,
        shades,
        backupCount,
        refillCount,
        cover,
        openPhoto,
        extraPhotos,
        ...attributes
      } = item
      const setID = item.collection === 'fashion' ? item.setId : undefined
      if (setID && item.collection === 'fashion') {
        set.run(setID, item.setName!)
        Reflect.deleteProperty(attributes, 'setId')
        Reflect.deleteProperty(attributes, 'setName')
      }
      insert.run(
        id,
        index,
        rev,
        kind,
        brand,
        place,
        setID ?? null,
        JSON.stringify(extraPhotos ? { ...attributes, extraPhotos: [] } : attributes),
      )
      if (backupCount !== undefined || refillCount !== undefined)
        stock.run(id, backupCount ?? null, refillCount ?? null)
      shades.forEach(({ c, f, ...rest }, i) => shade.run(id, i, c, f, JSON.stringify(rest)))
      if (cover) image.run(id, -1, cover.slice(7), '{}')
      if (openPhoto) image.run(id, 0, openPhoto.slice(7), '{}')
      extraPhotos?.forEach(({ src, ...rest }, i) => image.run(id, i + 1, src.slice(7), JSON.stringify(rest)))
    })
    for (const id of previous.keys()) remove.run(id)
    db.exec('DELETE FROM item_sets WHERE NOT EXISTS(SELECT 1 FROM products WHERE set_id=item_sets.id)')
    if (!isDeepStrictEqual(items, [...read().values()])) throw Error('Inventory round trip mismatch')
    db.prepare('INSERT OR REPLACE INTO record_state VALUES(1,?)').run(rev)
  }
  const stamps = db.prepare(
    new QueryBuilder().select({ id: products.id, revision: products.revision }).from(products).toSQL().sql,
  )
  return {
    items: () => [...read().values()],
    revision: () => revision.get()?.rev,
    replace,
    revisions: () => Object.fromEntries(stamps.all().map((r) => [String(r.id), Number(r.revision)])),
  }
}
