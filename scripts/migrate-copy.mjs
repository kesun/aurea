// The source is always read-only. A new sibling in Backups is the only output.
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { records } from '../src/server/records.ts'
import { inventorySchema } from '../src/shared/inventory.ts'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
const source = new DatabaseSync('Data/inventory.sqlite', { readOnly: true })
const out = path.resolve('Backups', 'relational-' + randomUUID() + '.sqlite')
const temp = out + '.partial'
source.prepare('VACUUM INTO ?').run(temp)
source.close()
const db = new DatabaseSync(temp)
const { rev, body } = db.prepare('SELECT * FROM library').get()
const hairPrefs = JSON.parse(db.prepare('SELECT body FROM hair_preferences').get()?.body ?? '{}')
const items = JSON.parse(body)
inventorySchema.parse({ rev, items, hairPrefs })
db.exec('BEGIN IMMEDIATE')
try {
  const store = records(db)
  store.replace(items, rev)
  assert.deepEqual(store.items(), items)
  assert.equal(store.revision(), rev)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  db.exec('COMMIT')
} finally {
  db.close()
}
fs.renameSync(temp, out)
console.log(out)
