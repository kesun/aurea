import { initialize, records, schemaVersion } from './records.ts'
import fs from 'node:fs'
import path from 'node:path'

import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, randomUUID } from 'node:crypto'
import { QueryBuilder } from 'drizzle-orm/sqlite-core'
import { eq, sql } from 'drizzle-orm'
import { preferences, photos } from './schema.ts'
import { jpeg, type Item, type HairPrefs } from '../shared/inventory.ts'
import { data, backups } from './config.ts'
const databasePath = path.join(data, 'inventory.sqlite')
const fresh = !fs.existsSync(databasePath)
const db = new DatabaseSync(databasePath)
if (fresh) initialize(db)
const store = records(db)
export const revision = store.revision
revision()
// A raw SQLite restore requires a restart. Even an equal or lower revision
// then starts a new history for connected clients and offline snapshots.
export const generation = randomUUID()

// Prepare Drizzle projections once. Node SQLite runs them synchronously inside the save transaction.
const qb = new QueryBuilder()
const prefs = db.prepare(
  qb
    .select({ body: preferences.body })
    .from(preferences)
    .where(eq(preferences.id, sql.raw('1')))
    .toSQL().sql,
)
const bytes = db.prepare(
  qb
    .select({ jpeg: photos.jpeg })
    .from(photos)
    .where(eq(photos.id, sql.placeholder('id')))
    .toSQL().sql,
)
export const readHair = (): HairPrefs => JSON.parse(String(prefs.get()?.body ?? '{}'))
export const photo = (id: string) => bytes.get(id)?.jpeg as Uint8Array | undefined
export const readItems = store.items
export const revisions = store.revisions
export function snapshot() {
  const date = new Date().toISOString().slice(0, 10)
  const dest = path.join(backups, date + '-v' + schemaVersion + '.sqlite')
  if (fs.existsSync(dest) || !revision()) return
  const tmp = dest + '.' + randomBytes(6).toString('hex')
  db.prepare('VACUUM INTO ?').run(tmp)
  fs.renameSync(tmp, dest)
}
export function save(items: Item[], hairPrefs?: HairPrefs, original?: Item[]) {
  snapshot()
  db.exec('BEGIN IMMEDIATE')
  try {
    const used = new Set<string>()
    for (const p of items) {
      for (const photoRef of p.photos) {
        const v = photoRef.src
        let id
        if (jpeg.test(v)) {
          const bytes = Buffer.from(v.slice(23), 'base64')
          if (bytes[0] !== 255 || bytes[1] !== 216) throw Error()
          id = createHash('sha256').update(bytes).digest('hex')
          db.prepare('INSERT OR IGNORE INTO photos VALUES(?,?)').run(id, bytes)
        } else {
          id = v.slice(7)
          if (!/^\/photo\/[a-f0-9]{64}$/.test(v) || !db.prepare('SELECT 1 FROM photos WHERE id=?').get(id))
            throw Error()
        }
        photoRef.src = '/photo/' + id
        used.add(id)
      }
    }
    store.replace(items, revision() + 1, original)
    for (const { id } of db.prepare('SELECT id FROM photos').all())
      if (!used.has(String(id))) db.prepare('DELETE FROM photos WHERE id=?').run(id)
    if (hairPrefs !== undefined)
      db.prepare('INSERT OR REPLACE INTO hair_preferences VALUES(1,?)').run(JSON.stringify(hairPrefs))
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}

export function exportLibrary() {
  const items = readItems()
  for (const p of items)
    for (const photoRef of p.photos) {
      const original = photo(photoRef.src.slice(7))
      if (!original) throw Error('Missing original')
      photoRef.src = 'data:image/jpeg;base64,' + Buffer.from(original).toString('base64')
    }
  return { aurea: 2, items, hairPrefs: readHair() }
}
