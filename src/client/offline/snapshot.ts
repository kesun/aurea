import type { Inventory, Item } from '../../shared/inventory.ts'
export function offlineFiles(list: Item[]) {
  const files = new Set<string>()
  for (const p of list) {
    for (const url of [p.cover, p.openPhoto, ...(p.extraPhotos || []).map((t) => t.src)])
      if (/^\/photo\/[0-9a-f]{64}$/.test(url)) files.add(url)
    const grid = p.cover || p.openPhoto
    if (grid?.startsWith('/photo/'))
      for (const size of [400, 600]) files.add(grid.replace('/photo/', '/thumb/' + size + '/'))
  }
  return files
}

export async function publishSnapshot(
  data: Inventory,
  isCurrent: () => boolean,
  progress: (message: string, connected: boolean) => void,
  onPublished: () => void,
) {
  const store = async () => {
    const cache = await caches.open('aurea-photos-1')
    const files = offlineFiles(data.items)
    const existing = new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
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
    const previous = await cache.match('/offline-library')
    if (previous && (await previous.json()).rev > data.rev) return
    await cache.put('/offline-library', new Response(JSON.stringify({ ...data, saved: Date.now() })))
    onPublished()
    progress('Connected · Synced', true)
    for (const path of existing) if (path !== '/offline-library' && !files.has(path)) await cache.delete(path)
  }
  if (navigator.locks) await navigator.locks.request('aurea-sync', store)
  else await store()
}
