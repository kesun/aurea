import { setImmediate } from 'node:timers/promises'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import { data } from './config.ts'
import { photo } from './repository.ts'
import { cardPhoto, type Item } from '../shared/inventory.ts'
import sharp from 'sharp'
const previews = new DatabaseSync(path.join(data, 'thumbnails.sqlite'))
previews.exec('CREATE TABLE IF NOT EXISTS thumbs(id TEXT PRIMARY KEY, small BLOB, regular BLOB)')
const hasPreview = previews.prepare('SELECT 1 FROM thumbs WHERE id=?')
const getPreview = previews.prepare('SELECT small,regular FROM thumbs WHERE id=?')
const putPreview = previews.prepare('INSERT OR REPLACE INTO thumbs VALUES(?,?,?)')
const pending = new Map<string, Promise<void>>()
const gridPhotos = new Set<string>()
const covers = new Map<string, string>()
function indexCover(item: Item) {
  const id = cardPhoto(item)?.slice(7)
  if (id) {
    covers.set(item.uid, id)
    gridPhotos.add(id)
  } else covers.delete(item.uid)
  return id
}

export async function updatePreview(item: Item) {
  const previous = covers.get(item.uid)
  const id = indexCover(item)
  if (previous === id) return
  if (previous && !Array.from(covers.values()).includes(previous)) gridPhotos.delete(previous)
  if (!id) return
  await setImmediate()
  if (gridPhotos.has(id) && !hasPreview.get(id)) await generatePreview(id)
}
function generatePreview(id: string) {
  if (pending.has(id)) return pending.get(id)
  const task = (async () => {
    const bytes = photo(id)
    if (!bytes) return
    const image = sharp(bytes, { limitInputPixels: 16000000 }).autoOrient()
    const resize = (size: number) =>
      image
        .clone()
        .resize(size, size, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82 })
        .toBuffer()
    const regular = await resize(600),
      small = await resize(400)
    if (gridPhotos.has(id)) putPreview.run(id, small, regular)
  })()
    .catch((e) => console.warn('Preview unavailable:', e.message))
    .finally(() => pending.delete(id))
  pending.set(id, task)
  return task
}
let generation = 0
export async function warmPreviews(items: Item[]) {
  const batch = ++generation
  covers.clear()
  gridPhotos.clear()
  items.forEach(indexCover)
  await setImmediate()
  if (batch !== generation) return
  for (const { id } of previews.prepare('SELECT id FROM thumbs').all()) {
    if (!gridPhotos.has(String(id))) previews.prepare('DELETE FROM thumbs WHERE id=?').run(id)
  }
  // Process one photo at a time in the background. Visible cards can jump the queue.
  for (const id of gridPhotos) {
    if (batch !== generation) break
    if (!hasPreview.get(id)) await generatePreview(id)
  }
}

export async function thumbnail(id: string, size: string) {
  if (!gridPhotos.has(id)) return
  if (!hasPreview.get(id)) await generatePreview(id)
  const pair = getPreview.get(id)
  return pair?.[size === '400' ? 'small' : 'regular'] as Uint8Array | undefined
}
