import type { ResultRow, Product } from '../features/types.ts'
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
  tiles: { index: number; colour: string; finish: string; brand: string; title: string; detail: string }[]
}
export type CardData = {
  row: ResultRow
  label: string
  labels: { line: string; heading: string; title: string; caption: string[] }
  fashion: boolean
  shape: string
  set?: { name: string; count: number }
}
type GridData =
  | { kind: 'products'; cards: CardData[] }
  | { kind: 'shades'; groups: ShadeGroup[] }
  | { kind: 'empty'; message: string; art?: string }
interface Panels {
  compact: boolean
  selected: Set<Product> | null
  grid: GridData

  prepGroups: PrepGroup[]
  scentPair: { scent: NonNullable<Scent>; families: string[]; style: string; photo: string } | null
}
export const useResults = create<Panels>(() => ({
  compact: false,
  selected: null,
  grid: { kind: 'empty', message: '' },
  prepGroups: [],
  scentPair: null,
}))
export function present<K extends keyof Panels>(name: K, value: Panels[K]) {
  useResults.setState({ [name]: value } as Pick<Panels, K>)
}
