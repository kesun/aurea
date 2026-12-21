import type { Item } from '../shared/inventory.ts'
interface ProductLabel {
  kind: string
  format?: string
  name?: string
  detail?: string
}
export const settingKind = 'Setting & Finishing'
export const browDefinition = ['Pen', 'Pencil', 'Pomade', 'Powder', 'Powder palette']
export const browStyling = ['Brow mascara', 'Clear gel', 'Tinted gel', 'Wax']
export const stylingBrow = (p: ProductLabel) => p.kind === 'Eyebrow' && browStyling.includes(p.format || '')
export const falseLashes = 'False eyelashes'
export function productDetail(p: Item) {
  if (p.kind === falseLashes) return [p.lashPlacement ?? 'Upper', p.detail].filter(Boolean).join(' · ')
  return !p.shades.length || p.kind === 'Mascara' ? p.detail : undefined
}
export const isLashProduct = (kind: string) => kind === 'Mascara' || kind === falseLashes
export const lashBase = 'Lash primer / mascara base',
  lashCurl = 'Curl-holding base',
  lashTop = 'Mascara top coat',
  lashMulti = '3-in-1 curl holder'
export function lashRole(format?: string) {
  return format === lashBase || format === lashCurl ? 'lashBase' : format === lashTop ? 'lashTop' : 'lashes'
}
export const optionalShade = (kind: string, format?: string) =>
  isLashProduct(kind) ||
  kind === settingKind ||
  (kind === 'Eyebrow' && ['Clear gel', 'Wax'].includes(format || ''))
export const clearFormat = (kind: string, format?: string) =>
  (kind === 'Eyebrow' && format === 'Clear gel') || (kind === 'Mascara' && format === 'Clear mascara')
export const isClear = (p: Item) => p.colourless === true
export const surfaceFinish = (p: Item) => (p.kind === settingKind ? p.detail || '' : p.colourlessFinish || '')
export function browPans(kind: string, format?: string) {
  return kind === 'Eyebrow' && (!format || format === 'Powder' || format === 'Powder palette')
}
export function usesPans(kind: string, format?: string) {
  if (kind === settingKind) return false
  if (browPans(kind, format)) return true
  if (!format) return kind === 'Eyeshadow' || kind === 'Aegyo sal'
  return ['Palette', 'Pressed single', 'Pressed powder'].includes(format || '')
}
export const scentFamilies = (p: ProductLabel) =>
  (p?.detail || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
export function productTitle(p: ProductLabel) {
  return p.name?.trim() || productType(p) || p.kind
}
export function productType(p: ProductLabel) {
  return p.format?.trim()
}
