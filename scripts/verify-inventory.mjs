import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { records, schemaVersion } from '../src/server/records.ts'
import { inventorySchema } from '../src/shared/inventory.ts'

const file = process.argv[2] || 'Data/inventory.sqlite'
const db = new DatabaseSync(file, { readOnly: true })
try {
  db.exec('BEGIN')
  const store = records(db)
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  const items = store.items()
  const inbox = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='inbox'").get()
    ? JSON.parse(db.prepare('SELECT body FROM inbox').get()?.body ?? '[]')
    : []
  const rev = store.revision()
  const hairPrefs = JSON.parse(db.prepare('SELECT body FROM hair_preferences WHERE id=1').get()?.body ?? '{}')
  const check = inventorySchema.safeParse({
    rev,
    generation: randomUUID(),
    items,
    inbox,
    itemRevisions: store.revisions(),
    hairPrefs,
  })
  if (!check.success) throw Error('Invalid inventory at ' + check.error.issues[0].path.join('.'))
  const missing = new Set([...items, ...inbox].flatMap((p) => p.photos.map((t) => t.src)))
  let photos = 0
  for (const { id, jpeg } of db.prepare('SELECT id,jpeg FROM photos').iterate()) {
    assert.equal(createHash('sha256').update(jpeg).digest('hex'), id, 'Damaged original photo')
    assert(missing.delete('/photo/' + id), 'Unreferenced photo')
    photos++
  }
  assert.equal(missing.size, 0, 'Missing original photo')
  console.log({
    schemaVersion,
    rev,
    products: items.length,
    drafts: inbox.length,
    shades: items.reduce((n, p) => n + p.shades.length, 0),
    photos,
  })
} finally {
  db.close()
}
