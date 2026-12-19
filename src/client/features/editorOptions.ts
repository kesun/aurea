import { shadeRows } from '../stores/shades.ts'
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
import { $, specs, alphabetical, finishes } from './controls.ts'
import type { Product } from './types.ts'
import { fashionTypes } from '../../domain/style.ts'
import { configureCollection } from './wardrobe.ts'
import { session } from './session.ts'
import { editingBrowPans } from './options.ts'
import { showTiers } from './photos.ts'
import { draw } from './sampling.ts'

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
  useEditorDraft.setState({ format, detail: p?.detail ?? '' })
  const fragrance = !session.fashion && useEditorDraft.getState().kind === 'Fragrances'
  $('detailField').hidden = session.fashion || fragrance
  $('scentPicker').hidden = !fragrance
  $('scentMenu').open = false
  if (fragrance) {
    const selected = scentFamilies({ ...p, kind: 'Fragrances' })
    useEditorDraft.setState({ families: specs.Fragrances.values.filter((v) => selected.includes(v)) })
  }
  syncFormat()
}

export function syncFormat() {
  const pans = editorPans(),
    scent = useEditorDraft.getState().kind === 'Fragrances'
  $('scentFields').hidden = $('scentFields').disabled = !scent
  $('fashionFields').hidden = !session.fashion
  const clearBrow =
    useEditorDraft.getState().kind === 'Eyebrow' && useEditorDraft.getState().format === 'Clear gel'
  const fixed = clearFormat(useEditorDraft.getState().kind, useEditorDraft.getState().format)
  $('clearField').hidden = scent || session.fashion
  if (fixed) useEditorDraft.setState({ colourless: true })

  const clear = !scent && !session.fashion && useEditorDraft.getState().colourless
  $('colourField').hidden = scent || clearBrow
  $('makeupTools').hidden = $('insideAdd').hidden = scent || session.fashion || clear
  $('categoryHelp').hidden = scent || session.fashion
  $('formatName').textContent = session.fashion
    ? 'Item type'
    : scent
      ? 'Concentration / type'
      : 'Product format'
  $('autoPans').hidden = $('gridPans').hidden = !pans
  $('coverText').textContent = session.fashion
    ? '+ Item photo'
    : scent
      ? '+ Bottle photo'
      : '+ Exterior photo'
  $('interiorText').textContent = '+ Interior photo'
  const setting = useEditorDraft.getState().kind === settingKind
  $('clearOptions').hidden = !clear || setting
  $('shadeEdits').classList.toggle('productFinish', setting)
  $('finishHelp').hidden = setting
  if (setting) $('bulkFinish').open = false
  $('categoryHelp').textContent = clear
    ? 'Applies without colour. No shade sampling needed.'
    : useEditorDraft.getState().kind === 'Face primer'
      ? 'Sample the tint, or select Clear / colourless if the primer dries clear.'
      : useEditorDraft.getState().kind === 'Aegyo sal'
        ? pans
          ? 'Scan the palette or tap each pan. Set each finish to distinguish soft shadows from sparkle.'
          : 'Sample each shade separately. For a dual-ended pencil, add both ends.'
        : useEditorDraft.getState().kind === 'Mascara'
          ? 'Choose the type and effect. Leave clear products without a shade. Add a swatch for coloured mascara.'
          : clearBrow
            ? 'Clear gel needs no colour. Choose its hold and add a product photo.'
            : useEditorDraft.getState().kind === 'Eyebrow' && useEditorDraft.getState().format === 'Wax'
              ? 'Add a shade only for tinted wax. Leave clear wax without a shade.'
              : setting
                ? 'Shades are optional. Skip sampling for clear sprays and translucent powders. For tinted powder, sample the product or add a shade manually.'
                : editingBrowPans()
                  ? 'Tap each brow colour to add it, or use Auto-detect pans or Grid.'
                  : pans
                    ? 'Scan the open palette or tap individual pans.'
                    : 'Photograph the product or a swatch to sample its colour, or add a shade manually.'
}

function refreshFormat() {
  session.photoAction = editingBrowPans() || !shadeRows().length ? 'add' : 'select'
  showTiers()
  draw()
}

export const allFinishes = alphabetical(new Set([...finishes, ...specs[settingKind].values]))
export function bindEditorOptions(signal: AbortSignal) {
  $('scentMenu').onkeydown = (e) => {
    if (e.key === 'Escape' && $('scentMenu').open) {
      e.preventDefault()
      $('scentMenu').open = false
      $('scentMenu').querySelector('summary')!.focus()
    }
  }

  $('editorBody').addEventListener?.(
    'click',
    (e) => {
      if (!(e.target as HTMLElement).closest<HTMLElement>('#scentPicker')) $('scentMenu').open = false
    },
    { signal },
  )

  configureCollection()
}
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
    colourless: !clearFormat(kind, previous.format) && previous.colourless,
  })
  syncFormat()
  refreshFormat()
}
