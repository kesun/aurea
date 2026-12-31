import { z } from 'zod'
import { cardPhoto, inventorySchema, type Inventory, type Item } from '../../shared/inventory.ts'
const snapshotSchema = z.strictObject({
  version: z.literal(2),
  saved: z.int().positive(),
  inventory: inventorySchema,
})
export async function readSnapshot(cache?: Cache) {
  const store = cache ?? (await caches.open('aurea-photos-1'))
  const saved = await store.match('/offline-library')
  if (!saved) return
  return snapshotSchema.safeParse(await saved.json().catch(() => null)).data
}
export function offlineFiles(list: Item[], inbox: Item[] = []) {
  const files = new Set<string>()
  for (const p of list) {
    for (const { src: url } of p.photos) if (/^\/photo\/[0-9a-f]{64}$/.test(url)) files.add(url)
    const grid = cardPhoto(p)
    if (grid?.startsWith('/photo/'))
      for (const size of [400, 600]) files.add(grid.replace('/photo/', '/thumb/' + size + '/'))
  }
  for (const draft of inbox) for (const { src } of draft.photos) if (src.startsWith('/photo/')) files.add(src)
  return files
}

// Only reuse a completed scan while the shared cache still holds our snapshot.
let verified: { generation: string; rev: number; files: Set<string> } | undefined

export async function publishSnapshot(
  data: Inventory,
  isCurrent: () => boolean,
  progress: (message: string, connected: boolean) => void,
  onPublished: () => void,
) {
  const store = async () => {
    const cache = await caches.open('aurea-photos-1')
    const files = offlineFiles(data.items, data.inbox)
    const previous = (await readSnapshot(cache))?.inventory
    if (!isCurrent() || (previous?.generation === data.generation && previous.rev > data.rev)) return
    const existing =
      navigator.locks &&
      verified &&
      previous?.generation === verified.generation &&
      previous.rev === verified.rev &&
      data.generation === verified.generation
        ? verified.files
        : new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
    verified = undefined
    const todo = [...files].filter((url) => !existing.has(url))
    let done = files.size - todo.length
    const showProgress = () =>
      progress('Connected · Syncing ' + done + ' / ' + files.size + ' images · Keep Auréa open', true)
    showProgress()
    const workers = Array.from({ length: 3 }, async () => {
      while (todo.length) {
        const url = todo.shift()!
        const r = await fetch(url, { headers: { 'X-Offline-Copy': '1' }, signal: AbortSignal.timeout(30000) })
        if (r.status !== 200 || !r.headers.get('Content-Type')?.startsWith('image/')) throw Error()
        await cache.put(url, r)
        done++
        if (done % 5 === 0 || done === files.size) showProgress()
      }
    })
    const results = await Promise.allSettled(workers)
    if (results.some((r) => r.status === 'rejected')) throw Error()
    if (!isCurrent()) return
    const latest = navigator.locks ? previous : (await readSnapshot(cache))?.inventory
    if (!isCurrent() || (latest?.generation === data.generation && latest.rev > data.rev)) return
    await cache.put('/offline-library', Response.json({ version: 2, inventory: data, saved: Date.now() }))
    onPublished()
    progress('Connected · Synced', true)
    for (const path of existing) if (path !== '/offline-library' && !files.has(path)) await cache.delete(path)
    if (navigator.locks) verified = { generation: data.generation, rev: data.rev, files }
  }
  if (navigator.locks) await navigator.locks.request('aurea-sync', store)
  else await store()
}
