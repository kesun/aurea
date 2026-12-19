import { QueryClient, MutationObserver, useQuery } from '@tanstack/react-query'
import { inventorySchema, type Inventory } from '../../shared/inventory.ts'
const inventoryKey = ['library'] as const
const initialInventory: Inventory = { rev: -1, items: [], hairPrefs: {} }
export function currentInventory() {
  return client.getQueryData<Inventory>(inventoryKey) ?? initialInventory
}
export function publishInventory(data: Inventory) {
  const cached = client.getQueryData<Inventory>(inventoryKey)
  if (data !== cached && (!cached || data.rev >= cached.rev)) client.setQueryData(inventoryKey, data)
}
export function useInventory() {
  return useQuery<Inventory>({ queryKey: inventoryKey, enabled: false }).data
}
export function useArchivedCount() {
  return (
    useQuery<Inventory, Error, number>({
      queryKey: inventoryKey,
      enabled: false,
      select: (data) => data.items.filter((item) => item.archivedAt).length,
    }).data ?? 0
  )
}
// A home LAN can work when the browser reports no internet connection.
// Never queue inventory writes or automatically retry a stale revision.
export const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, networkMode: 'always', structuralSharing: false },
    mutations: { retry: false, networkMode: 'always', gcTime: 0 },
  },
})
type Result = { response: Response; data?: Inventory }
async function decode(response: Response): Promise<Result> {
  if (!response.ok || response.status === 204) return { response }
  const data = inventorySchema.parse(await response.json())
  // The synchronization owner accepts the response only if the request is still current.
  return { response, data }
}
export async function getLibrary(rev: number, signal: AbortSignal) {
  // Conditional polling stays separate from the snapshot. A 204 has no document.
  const queryKey = ['poll', rev]
  const cancel = () => {
    void client.cancelQueries({ queryKey, exact: true })
  }
  signal.throwIfAborted()
  signal.addEventListener('abort', cancel, { once: true })
  return client
    .fetchQuery({
      queryKey,
      gcTime: 0,
      staleTime: 0,
      queryFn: async () =>
        decode(
          await fetch('/library', { headers: { 'X-Revision': String(rev) }, cache: 'no-store', signal }),
        ),
    })
    .finally(() => signal.removeEventListener('abort', cancel))
}
// Only a single in-place edit can use an item stamp. Reorders, imports,
// inserts, deletes, bulk edits and preference changes require the whole revision.
export function writeRequest(previous: Inventory | undefined, next: Inventory) {
  if (
    previous?.itemRevisions &&
    previous.rev === next.rev &&
    previous.items.length === next.items.length &&
    previous.hairPrefs === next.hairPrefs
  ) {
    const changed = next.items.filter((p, i) => p !== previous.items[i])
    const item = changed[0]
    if (changed.length === 1 && item.uid && previous.items[next.items.indexOf(item)].uid === item.uid) {
      const revision = previous.itemRevisions[item.uid]
      if (revision !== undefined) return { url: '/library/' + item.uid, payload: { item, revision } }
    }
  }
  return { url: '/library', payload: next }
}
export async function saveLibrary(snapshot: Inventory, scope: 'item' | 'collection') {
  const { url, payload } = writeRequest(scope === 'item' ? currentInventory() : undefined, snapshot)
  const mutation = new MutationObserver(client, {
    mutationFn: async () =>
      decode(
        await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      ),
  })
  return mutation.mutate()
}
