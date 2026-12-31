import { create } from 'zustand'
import {
  inventorySchema,
  itemSchema,
  protocol,
  type Collection,
  type Inventory,
  type Today,
  type LookbookEntries,
} from '../../shared/inventory.ts'
export const useInventory = create<Inventory | undefined>(() => undefined)
const initialInventory: Inventory = { rev: -1, generation: '', itemRevisions: {}, items: [], hairPrefs: {} }
export function currentInventory() {
  return useInventory.getState() ?? initialInventory
}
export function publishInventory(data: Inventory) {
  const cached = currentInventory()
  if (data.generation === cached.generation && data.rev < cached.rev) return false
  useInventory.setState(data, true)
  return true
}
export function useArchivedCount() {
  return useInventory((data) => data?.items.filter((item) => item.archivedAt).length ?? 0)
}
type Result = { response: Response; data?: Inventory }
async function decode(response: Response, base?: Inventory): Promise<Result> {
  if (!response.ok || response.status === 204) return { response }
  const json = await response.json()
  if (base && json.item) {
    const item = itemSchema.parse(json.item)
    const rev = base.rev + 1
    if (json.rev !== rev || base.itemRevisions[item.uid] === undefined)
      throw Error('Unexpected item revision')
    return {
      response,
      data: {
        ...base,
        rev,
        items: base.items.map((p) => (p.uid === item.uid ? item : p)),
        itemRevisions: { ...base.itemRevisions, [item.uid]: rev },
      },
    }
  }
  const data = inventorySchema.parse(json)
  // The synchronization owner accepts the response only if the request is still current.
  return { response, data }
}
export async function getLibrary({ rev, generation }: Inventory, signal: AbortSignal) {
  return decode(
    await fetch('/library', {
      headers: { 'X-Aurea-Protocol': protocol, 'X-Revision': String(rev), 'X-Aurea-Generation': generation },
      cache: 'no-store',
      signal,
    }),
  )
}
// Only a single in-place edit can use an item stamp. Reorders, imports,
// inserts, deletes, bulk edits and preference changes require the whole revision.
export function writeRequest(previous: Inventory | undefined, next: Collection) {
  if (
    previous &&
    next.inbox === undefined &&
    previous.rev === next.rev &&
    previous.items.length === next.items.length &&
    previous.hairPrefs === next.hairPrefs
  ) {
    const changed = next.items.filter((p, i) => p !== previous.items[i])
    const item = changed[0]
    if (changed.length === 1 && previous.items[next.items.indexOf(item)].uid === item.uid) {
      const revision = previous.itemRevisions[item.uid]
      if (revision !== undefined)
        return { url: '/library/' + item.uid, payload: { item, revision, baseRev: previous.rev } }
    }
  }
  return { url: '/library', payload: next }
}
export async function saveLibrary(snapshot: Collection, scope: 'item' | 'collection') {
  const { url, payload } = writeRequest(scope === 'item' ? currentInventory() : undefined, snapshot)
  return putLibrary(url, payload, 'baseRev' in payload ? currentInventory() : undefined)
}
export function saveLookbook(lookbook: LookbookEntries, rev: number) {
  return putLibrary('/lookbook', { rev, lookbook })
}
export function saveTodayLook(today: Today) {
  return putLibrary('/today', { rev: currentInventory().rev, today })
}
async function putLibrary(url: string, payload: unknown, base?: Inventory) {
  return decode(await putJson(url, payload), base)
}
export async function recognizeLabel(src: string): Promise<string> {
  const r = await putJson('/label', { src })
  if (!r.ok) throw Error()
  return (await r.json()).text
}
export async function shortcutSetup(action: 'code' | 'pair' | 'revoke', code?: string) {
  const response = await putJson('/shortcut/' + action, { code })
  if (!response.ok) throw Error()
  return response.json() as Promise<{ code?: string; authorization?: string }>
}
function putJson(url: string, payload: unknown) {
  const { generation } = currentInventory()
  return fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Aurea-Protocol': protocol,
      'X-Aurea-Generation': generation,
    },
    body: JSON.stringify(payload),
  })
}
