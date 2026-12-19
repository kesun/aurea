import type { ResultRow } from '../features/types.ts'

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
export type GridData =
  | { kind: 'products'; cards: CardData[] }
  | { kind: 'shades'; rows: ResultRow[]; groups: ShadeGroup[] }
  | { kind: 'empty'; message: string; art?: string }
