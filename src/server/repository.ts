import { records } from './records.ts'
import fs from 'node:fs'
import path from 'node:path'

import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash } from 'node:crypto'
import { QueryBuilder } from 'drizzle-orm/sqlite-core'
import { eq, sql } from 'drizzle-orm'
import { library, preferences, photos } from './schema.ts'
import type { Item, HairPrefs } from '../shared/inventory.ts'
import { data, backups } from './config.ts'
const databasePath = path.join(data, 'inventory.sqlite')
const fresh = !fs.existsSync(databasePath)
const db = new DatabaseSync(databasePath)
db.exec(`CREATE TABLE IF NOT EXISTS library(rev INTEGER, body TEXT);
INSERT INTO library SELECT 0,'[]' WHERE NOT EXISTS(SELECT 1 FROM library);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, jpeg BLOB);`)
db.exec('CREATE TABLE IF NOT EXISTS hair_preferences(id INTEGER PRIMARY KEY, body TEXT NOT NULL)')

// Prepare Drizzle projections once. Node SQLite runs them synchronously inside the save transaction.
const qb = new QueryBuilder()
const current = db.prepare(qb.select().from(library).toSQL().sql)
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
export const read = () => current.get() as typeof library.$inferSelect
export const photo = (id: string) => bytes.get(id)?.jpeg as Uint8Array | undefined
// Never migrate an existing inventory at startup. Explicitly converted copies
// have a committed marker. New installations create these tables from the start.
const migrated = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='record_state'").get()
const store = migrated || fresh ? records(db) : undefined
if (store && store.revision() !== read().rev) {
  if (migrated) throw Error('Inventory revisions differ. Rehearse migration again on a fresh copy.')
  store.replace(JSON.parse(read().body), read().rev)
}
export const readItems = (): Item[] => (store ? store.items() : JSON.parse(read().body))
export const revisions = () => store?.revisions()
export function snapshot() {
  const date = new Date().toISOString().slice(0, 10)
  const dest = path.join(backups, date + '.sqlite')
  if (fs.existsSync(dest) || !read().rev) return
  const tmp = dest + '.' + randomBytes(6).toString('hex')
  db.prepare('VACUUM INTO ?').run(tmp)
  fs.renameSync(tmp, dest)
}
function photoFields(p: Item): [Record<string, unknown>, string][] {
  const extras = p.extraPhotos ?? []
  if (!Array.isArray(extras) || extras.some((t) => !t?.src) || (extras.length && !p.openPhoto)) throw Error()
  return [
    [p, 'cover'],
    [p, 'openPhoto'],
    ...extras.map((t) => [t, 'src'] as [Record<string, unknown>, string]),
  ]
}
export function save(items: Item[], hairPrefs?: HairPrefs) {
  snapshot()
  db.exec('BEGIN IMMEDIATE')
  try {
    const used = new Set<string>()
    for (const p of items) {
      for (const [owner, key] of photoFields(p)) {
        const v = owner[key]
        if (v === '') continue
        if (typeof v !== 'string') throw Error()
        let id
        if (/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(v)) {
          const bytes = Buffer.from(v.slice(23), 'base64')
          if (bytes[0] !== 255 || bytes[1] !== 216) throw Error()
          id = createHash('sha256').update(bytes).digest('hex')
          db.prepare('INSERT OR IGNORE INTO photos VALUES(?,?)').run(id, bytes)
        } else {
          id = v.slice(7)
          if (!/^\/photo\/[a-f0-9]{64}$/.test(v) || !db.prepare('SELECT 1 FROM photos WHERE id=?').get(id))
            throw Error()
        }
        owner[key] = '/photo/' + id
        used.add(id)
      }
    }
    store?.replace(items, read().rev + 1)
    for (const { id } of db.prepare('SELECT id FROM photos').all())
      if (!used.has(String(id))) db.prepare('DELETE FROM photos WHERE id=?').run(id)
    db.prepare('UPDATE library SET rev=rev+1,body=?').run(JSON.stringify(items))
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
    for (const [owner, key] of photoFields(p)) {
      const ref = owner[key]
      if (typeof ref === 'string' && ref) {
        const original = photo(ref.slice(7))
        if (!original) throw Error('Missing original')
        owner[key] = 'data:image/jpeg;base64,' + Buffer.from(original).toString('base64')
      }
    }
  return { aurea: 1, items, hairPrefs: readHair() }
}
