import { DatabaseSync } from 'node:sqlite'
import { records } from '../src/server/records.ts'
import { readBackup, inventorySchema } from '../src/shared/inventory.ts'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const file = process.argv[2]
if (!file) throw Error('Pass a SQLite backup path')
const source = new DatabaseSync(file, { readOnly: true })
const db = new DatabaseSync(':memory:')
db.exec('CREATE TABLE photos(id TEXT PRIMARY KEY)')
const add = db.prepare('INSERT INTO photos VALUES(?)')
let photos = 0
for (const { id, jpeg } of source.prepare('SELECT id,jpeg FROM photos').iterate()) {
  assert.equal(createHash('sha256').update(jpeg).digest('hex'), id)
  add.run(id)
  photos++
}
const { body, rev } = source.prepare('SELECT * FROM library').get()
const items = JSON.parse(body),
  hairPrefs = JSON.parse(source.prepare('SELECT body FROM hair_preferences').get()?.body ?? '{}')
inventorySchema.parse({ items, rev, hairPrefs })
const store = records(db)
store.replace(items, rev)
assert.deepEqual(store.items(), items)
const lookup = source.prepare('SELECT jpeg FROM photos WHERE id=?')
const portable = JSON.parse(body, (_, v) =>
  typeof v === 'string' && /^\/photo\/[a-f0-9]{64}$/.test(v)
    ? 'data:image/jpeg;base64,' + Buffer.from(lookup.get(v.slice(7)).jpeg).toString('base64')
    : v,
)
const restored = readBackup({ aurea: 1, items: portable, hairPrefs })
assert.deepEqual(restored.items, portable)
assert.deepEqual(restored.hairPrefs, hairPrefs)
store.replace([], rev + 1)
assert.equal(store.items().length, 0)
store.replace(items, rev + 2)
assert.deepEqual(store.items(), items)
console.log({ rev, products: items.length, shades: items.reduce((n, p) => n + p.shades.length, 0), photos })
source.close()
db.close()
