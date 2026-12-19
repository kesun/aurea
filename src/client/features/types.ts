import type { Item, Shade } from '../../shared/inventory.ts'
import type { hairCatalogue } from '../../engines/hair.ts'
import type { MakeupSource } from '../../engines/makeup.ts'
import type { locateLumina } from '../../engines/photography.ts'
import type { pairScent } from '../../engines/fragrance.ts'
export type Product = Item & {
  setId?: string
  setName?: string
  seasons?: string[]
  size?: string
  material?: string
  remaining?: string
  volume?: string
  whiteRef?: string | null
  placeOrder?: number
}
export type Group = { name: string; id: string; pieces: Product[] }
export type Hair = (typeof hairCatalogue)[number]
export type Tier = { [key: string]: unknown; src: string; whiteRef?: string | null }
export type ResultRow = {
  p: Product
  i: number
  s?: Shade
  j?: number
  matches: number[]
  d: number
  lightness?: number
}
export type LookPick = MakeupSource['shades'][number] & {
  label?: string
  shine?: boolean
  lightness?: number
  weight?: number
  clearBrow?: LookPick
  clearFinish?: LookPick
  scentKey?: string
  checkDepth?: boolean
}
export type Photo = { photo: Tier; shade?: Shade }
export type XY = { x: number; y: number }
export type Point = [number, number]
export type PanRow = HTMLDivElement & {
  point?: Point
  tier: number
  area: number
  raw?: string
  manual?: boolean
  panName: HTMLInputElement
  onfocusin: (e: Event) => void
  children: HTMLCollectionOf<HTMLInputElement>
}
export type PanList = HTMLDivElement & { children: HTMLCollectionOf<PanRow> }
export type Reference = ReturnType<typeof locateLumina>
export type Scent = ReturnType<typeof pairScent>
