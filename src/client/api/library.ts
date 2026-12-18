import { QueryClient, MutationObserver } from '@tanstack/react-query'
import { inventorySchema, type Inventory } from '../../shared/inventory.ts'
const inventoryKey = ['library'] as const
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
  const cached = client.getQueryData<Inventory>(inventoryKey)
  if (!cached || data.rev >= cached.rev) client.setQueryData(inventoryKey, data)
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
export async function saveLibrary(snapshot: Inventory) {
  const mutation = new MutationObserver(client, {
    mutationFn: async (library: Inventory) =>
      decode(
        await fetch('/library', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(library),
        }),
      ),
  })
  return mutation.mutate(snapshot)
}
