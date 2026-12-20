import type { Item, Shade, ProductPhoto } from '../../shared/inventory.ts'
import type { hairCatalogue } from '../../domain/hairstyles.ts'
import type { MakeupSource } from '../../engines/makeup.ts'
import type { locateLumina } from '../../engines/photography.ts'
import type { pairScent } from '../../engines/fragrance.ts'
export type Product = Item & {
  setId?: string
  setName?: string
  seasons?: string[]
  size?: string
  material?: string
  topNotes?: string
  heartNotes?: string
  baseNotes?: string
  remaining?: string
  volume?: string
}
export type Group = { name: string; id: string; pieces: Product[] }
export type Hair = (typeof hairCatalogue)[number]
export type Tier = Omit<ProductPhoto, 'position'>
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
export type Photo = { photo: Tier; shade?: Shade; shadeNumber?: number }
export type XY = { x: number; y: number }
export type Point = [number, number]
export type PanRow = {
  uid: string
  id: number
  c: string
  n: string
  f: string
  point?: Point
  tier: number
  area: number
  raw?: string
  manual: boolean
  matched: boolean
  marked: boolean
}
export type Reference = ReturnType<typeof locateLumina>
export type Scent = ReturnType<typeof pairScent>
