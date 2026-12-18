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
export const stylingBrow = (p: ProductLabel) =>
  p.kind === 'Eyebrow' && (browStyling.includes(p.format || '') || p.format === 'Gel')
export const lashBase = 'Lash primer / mascara base',
  lashCurl = 'Curl-holding base',
  lashTop = 'Mascara top coat',
  lashMulti = '3-in-1 curl holder'
export function lashRole(format?: string) {
  return format === lashBase || format === lashCurl ? 'lashBase' : format === lashTop ? 'lashTop' : 'lashes'
}
export const optionalShade = (kind: string, format?: string) =>
  kind === 'Mascara' ||
  kind === settingKind ||
  (kind === 'Eyebrow' && ['Clear gel', 'Wax'].includes(format || ''))
export const clearFormat = (kind: string, format?: string) =>
  (kind === 'Eyebrow' && format === 'Clear gel') || (kind === 'Mascara' && format === 'Clear mascara')
export const isClear = (p: Item) =>
  !p.shades.length && (p.colourless === true || optionalShade(p.kind, p.format))
export const surfaceFinish = (p: Item) => (p.kind === settingKind ? p.detail || '' : p.colourlessFinish || '')
export function browPans(kind: string, format?: string) {
  return (
    kind === 'Eyebrow' &&
    (!format || format === 'Powder' || format === 'Palette' || format === 'Powder palette')
  )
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
  if (p.kind === 'Eyebrow' && p.format === 'Palette') return 'Powder palette'
  if (p.kind === 'Eyebrow' && p.format === 'Gel') return 'Tinted gel'
  return p.format?.trim()
}
