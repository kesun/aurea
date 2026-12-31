import { initialize, records, schemaVersion } from './records.ts'
import fs from 'node:fs'
import path from 'node:path'

import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, randomUUID } from 'node:crypto'
import {
  inboxSchema,
  type LookbookEntries,
  lookbookSchema,
  jpeg,
  type Item,
  type HairPrefs,
  type Today,
} from '../shared/inventory.ts'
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

db.exec(
  'CREATE TABLE IF NOT EXISTS inbox(singleton INTEGER PRIMARY KEY CHECK(singleton=1),body TEXT NOT NULL)',
)
export function readInbox(): Item[] {
  return inboxSchema.parse(JSON.parse(String(db.prepare('SELECT body FROM inbox').get()?.body ?? '[]')))
}
const prefs = db.prepare('SELECT body FROM hair_preferences WHERE id=1')
const bytes = db.prepare('SELECT jpeg FROM photos WHERE id=?')
export const readHair = (): HairPrefs => JSON.parse(String(prefs.get()?.body ?? '{}'))
export const photo = (id: string) => bytes.get(id)?.jpeg as Uint8Array | undefined
export const readItems = store.items
// Keep inventory order for brand matches without loading shades, photos or full reports.
const captureRows = db.prepare(
  "SELECT id,brand,json_extract(attributes,'$.collection') AS collection,json_extract(attributes,'$.capture.alias') AS alias,json_extract(attributes,'$.capture.digest') AS digest FROM products ORDER BY position",
)
export function captureSources() {
  return captureRows.all().map((row) => ({
    uid: String(row.id),
    brand: String(row.brand),
    collection: row.collection === 'fashion' ? 'fashion' : 'beauty',
    capture: row.digest
      ? { digest: String(row.digest), alias: typeof row.alias === 'string' ? row.alias : undefined }
      : undefined,
  }))
}
export const revisions = store.revisions
db.exec(
  'CREATE TABLE IF NOT EXISTS today_look(singleton INTEGER PRIMARY KEY CHECK(singleton=1), body TEXT NOT NULL)',
)
db.exec(
  'CREATE TABLE IF NOT EXISTS lookbook(singleton INTEGER PRIMARY KEY CHECK(singleton=1), body TEXT NOT NULL)',
)
export function readLookbook(): LookbookEntries {
  return lookbookSchema.parse(JSON.parse(String(db.prepare('SELECT body FROM lookbook').get()?.body ?? '[]')))
}
function replaceLookbook(entries: LookbookEntries) {
  db.prepare('INSERT OR REPLACE INTO lookbook VALUES(1,?)').run(JSON.stringify(entries))
}
export function saveLookbook(entries: LookbookEntries) {
  saveShared(() => replaceLookbook(entries))
}
const today = db.prepare('SELECT body FROM today_look')
export function readToday(): Today {
  return JSON.parse(String(today.get()?.body ?? 'null'))
}
export function saveToday(look: Today) {
  saveShared(() => {
    if (look) db.prepare('INSERT OR REPLACE INTO today_look VALUES(1,?)').run(JSON.stringify(look))
    else db.exec('DELETE FROM today_look')
  })
}
function saveShared(write: () => void) {
  snapshot()
  db.exec('BEGIN IMMEDIATE')
  try {
    write()
    db.exec('UPDATE record_state SET rev=rev+1 WHERE singleton=1')
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
export function snapshot() {
  const date = new Date().toISOString().slice(0, 10)
  const dest = path.join(backups, date + '-v' + schemaVersion + '.sqlite')
  if (fs.existsSync(dest) || !revision()) return
  const tmp = dest + '.' + randomBytes(6).toString('hex')
  db.prepare('VACUUM INTO ?').run(tmp)
  fs.renameSync(tmp, dest)
}

const addPhoto = db.prepare('INSERT OR IGNORE INTO photos VALUES(?,?)')
const hasPhoto = db.prepare('SELECT 1 FROM photos WHERE id=?')
function resolvePhotos(items: Item[]) {
  const used = new Set<string>()
  for (const p of items) {
    for (const photoRef of p.photos) {
      const v = photoRef.src
      let id
      if (jpeg.test(v)) {
        const bytes = Buffer.from(v.slice(23), 'base64')
        if (bytes[0] !== 255 || bytes[1] !== 216) throw Error()
        id = createHash('sha256').update(bytes).digest('hex')
        addPhoto.run(id, bytes)
      } else {
        id = v.slice(7)
        if (!/^\/photo\/[a-f0-9]{64}$/.test(v) || !hasPhoto.get(id)) throw Error()
      }
      photoRef.src = '/photo/' + id
      used.add(id)
    }
  }

  return used
}
function replaceInbox(inbox: Item[]) {
  db.prepare('INSERT OR REPLACE INTO inbox VALUES(1,?)').run(JSON.stringify(inbox))
}
export function appendCapture(draft: Item, inbox: Item[]) {
  saveShared(() => {
    resolvePhotos([draft])
    replaceInbox([draft, ...inbox])
  })
}
export const itemState = store.itemState
export function saveItem(item: Item, index: number) {
  saveShared(() => {
    resolvePhotos([item])
    const retained = new Set(readInbox().flatMap((p) => p.photos.map((t) => t.src.slice(7))))
    store.replaceItem(item, index, revision() + 1, retained)
  })
}
export function save(items: Item[], hairPrefs?: HairPrefs, lookbook?: LookbookEntries, inbox = readInbox()) {
  snapshot()
  db.exec('BEGIN IMMEDIATE')
  try {
    const ids = new Set(inbox.map((p) => p.uid))
    if (items.some((p) => ids.has(p.uid))) throw Error('Draft already exists')
    const used = resolvePhotos([...items, ...inbox])
    replaceInbox(inbox)
    store.replace(items, revision() + 1)
    for (const { id } of db.prepare('SELECT id FROM photos').all())
      if (!used.has(String(id))) db.prepare('DELETE FROM photos WHERE id=?').run(id)
    if (lookbook) replaceLookbook(lookbook)
    if (hairPrefs !== undefined)
      db.prepare('INSERT OR REPLACE INTO hair_preferences VALUES(1,?)').run(JSON.stringify(hairPrefs))
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}

export function exportLibrary() {
  const items = readItems(),
    inbox = readInbox()
  for (const p of [...items, ...inbox])
    for (const photoRef of p.photos) {
      const original = photo(photoRef.src.slice(7))
      if (!original) throw Error('Missing original')
      photoRef.src = 'data:image/jpeg;base64,' + Buffer.from(original).toString('base64')
    }
  return { aurea: 2, inbox, items, lookbook: readLookbook(), hairPrefs: readHair() }
}
