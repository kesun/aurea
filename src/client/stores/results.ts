import { flushSync } from 'react-dom'
import { create } from 'zustand'
import type { Scent } from '../features/types.ts'

export type PrepItem = { key: string; name: string; place: string; productKey?: string; cover?: string }
export type PrepGroup = {
  key: string
  place: string
  entries: (PrepItem & { index: number; photo: boolean })[]
}
export type ShadeGroup = {
  name: string
  count: boolean
  tiles: { index: number; colour: string; icon: string; brand: string; title: string; detail: string }[]
}
type GridData =
  | { kind: 'products'; generation: number; cards: { label: string; html?: string }[] }
  | { kind: 'shades'; groups: ShadeGroup[] }
  | { kind: 'empty'; message: string; art?: string }
interface Panels {
  grid: GridData

  collectionStats: [number, string][]
  prepGroups: PrepGroup[]
  scentPair: { scent: NonNullable<Scent>; families: string[]; style: string; photo: string } | null
  archiveList: { query: string; rows: { src: string; date: string; label: string; details: string }[] }
}
export const useResults = create<Panels>(() => ({
  grid: { kind: 'empty', message: '' },
  collectionStats: [],
  prepGroups: [],
  scentPair: null,
  archiveList: { query: '', rows: [] },
}))
export function present<K extends keyof Panels>(name: K, value: Panels[K]) {
  const commit = () => useResults.setState({ [name]: value } as Pick<Panels, K>)
  // The measurement pass and bulk selection need the new card nodes immediately.
  if (name === 'grid' && (value as GridData).kind === 'products') flushSync(commit)
  else commit()
}
