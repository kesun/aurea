import { shadeRows, useShades } from '../stores/shades.ts'
import { useEditorDraft } from '../stores/editor.ts'
import { seasons } from './collectionSelectors.ts'
import {
  usesPans,
  browPans,
  lashTop,
  lashRole,
  scentFamilies,
  clearFormat,
  settingKind,
} from '../../domain/products.ts'
import { specs, alphabetical, finishes } from './controls.ts'
import type { Product } from './types.ts'
import { fashionTypes } from '../../domain/style.ts'

export function editorPans() {
  return usesPans(useEditorDraft.getState().kind, useEditorDraft.getState().format)
}

export function unitLabel(i: number, count: number, pans: boolean) {
  return pans ? 'Pan ' + (i + 1) : count === 1 ? 'Shade' : 'Shade ' + (i + 1)
}

export function propertyFor(kind: string, format: string) {
  if (kind === 'Mascara') {
    if (format === lashTop)
      return {
        detail: 'Top coat effect',
        values: ['Curl hold', 'Gloss', 'Shimmer', 'Smudge protection', 'Waterproofing'],
      }
    if (lashRole(format) === 'lashBase')
      return { detail: 'Primer effect', values: ['Conditioning', 'Curl hold', 'Lengthening', 'Volumising'] }
  }
  if (Object.hasOwn(fashionTypes, kind)) return { detail: 'Season', values: seasons }
  if (browPans(kind, format) || (kind === 'Eyebrow' && ['Pencil', 'Pen', 'Pomade'].includes(format)))
    return specs.Contour
  return specs[kind as keyof typeof specs] || specs.Other
}

export function syncDetails(p?: Partial<Product>) {
  const { kind } = useEditorDraft.getState()
  const format =
    kind === 'Eyebrow'
      ? p?.format === 'Gel'
        ? 'Tinted gel'
        : p?.format === 'Palette' || (p?.format === 'Powder' && (p?.shades?.length ?? 0) > 1)
          ? 'Powder palette'
          : p?.format || ''
      : (p?.format ?? (kind === 'Aegyo sal' ? 'Palette' : ''))
  const selected = kind === 'Fragrances' ? scentFamilies({ ...p, kind: 'Fragrances' }) : []
  useEditorDraft.setState({
    format,
    detail: p?.detail ?? '',
    families: specs.Fragrances.values.filter((v) => selected.includes(v)),
    colourless: clearFormat(kind, format) || useEditorDraft.getState().colourless,
  })
}
export function categoryHelp(kind: string, format: string, clear: boolean) {
  const clearBrow = kind === 'Eyebrow' && format === 'Clear gel',
    setting = kind === settingKind,
    pans = usesPans(kind, format)
  return clear
    ? 'Applies without colour. No shade sampling needed.'
    : kind === 'Face primer'
      ? 'Sample the tint, or select Clear / colourless if the primer dries clear.'
      : kind === 'Aegyo sal'
        ? pans
          ? 'Scan the palette or tap each pan. Set each finish to distinguish soft shadows from sparkle.'
          : 'Sample each shade separately. For a dual-ended pencil, add both ends.'
        : kind === 'Mascara'
          ? 'Choose the type and effect. Leave clear products without a shade. Add a swatch for coloured mascara.'
          : clearBrow
            ? 'Clear gel needs no colour. Choose its hold and add a product photo.'
            : kind === 'Eyebrow' && format === 'Wax'
              ? 'Add a shade only for tinted wax. Leave clear wax without a shade.'
              : setting
                ? 'Shades are optional. Skip sampling for clear sprays and translucent powders. For tinted powder, sample the product or add a shade manually.'
                : browPans(kind, format)
                  ? 'Tap each brow colour to add it, or use Auto-detect pans or Grid.'
                  : pans
                    ? 'Scan the open palette or tap individual pans.'
                    : 'Photograph the product or a swatch to sample its colour, or add a shade manually.'
}

function refreshFormat() {
  const { kind, format } = useEditorDraft.getState()
  useShades.setState({ action: browPans(kind, format) || !shadeRows().length ? 'add' : 'select' })
}
export const allFinishes = alphabetical(new Set([...finishes, ...specs[settingKind].values]))
export function changeKind(kind: string) {
  useEditorDraft.setState({ kind, colourless: false, clearTexture: '' })
  syncDetails()
  refreshFormat()
}
export function changeFormat(format: string) {
  const previous = useEditorDraft.getState()
  const { kind } = previous
  const reset = propertyFor(kind, previous.format).detail !== propertyFor(kind, format).detail
  useEditorDraft.setState({
    format,
    detail: reset ? '' : previous.detail,
    colourless: clearFormat(kind, format) || (!clearFormat(kind, previous.format) && previous.colourless),
  })

  refreshFormat()
}
