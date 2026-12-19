import {
  usesPans,
  browPans,
  lashTop,
  lashRole,
  browDefinition,
  browStyling,
  scentFamilies,
  clearFormat,
  settingKind,
} from '../../domain/products.ts'
import { $, specs, alphabetical, opts, finishes } from './controls.ts'
import type { Product } from './types.ts'
import type { Shade } from '../../shared/inventory.ts'
import { fashionTypes } from '../../domain/style.ts'
import { seasons, configureCollection } from './wardrobe.ts'
import { session } from './session.ts'
import { editingBrowPans } from './options.ts'
import { showTiers } from './photos.ts'
import { draw } from './sampling.ts'
import { updateCut } from './attributes.ts'

export function editorPans() {
  return usesPans($('kind').value, $('format').value)
}

export function unitLabel(i: number, count: number, pans: boolean) {
  return pans ? 'Pan ' + (i + 1) : count === 1 ? 'Shade' : 'Shade ' + (i + 1)
}

export function displayShade(p: Product, s: Shade, j: number) {
  if (browPans(p.kind, p.format)) return 'Pan ' + (j + 1)
  if (usesPans(p.kind, p.format)) return s.n || 'Pan ' + (j + 1)
  if (p.shades.length === 1) return s.f === 'Unknown' ? 'Shade' : s.f
  return 'Shade ' + (j + 1)
}

function propertyFor(kind: string, format: string) {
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

export function selectedScents() {
  return Array.from(
    $('scentChoices').querySelectorAll?.<HTMLInputElement>('input:checked') || [],
    (el) => el.value,
  )
}

function summarizeScents() {
  const values = selectedScents()
  $('scentSummary').textContent =
    values.length > 2 ? values[0] + ' +' + (values.length - 1) : values.join(', ') || 'Not specified'
  $('scentSummary').title = values.join(', ')
}

export function syncDetails(p?: Partial<Product>) {
  const spec = session.fashion
    ? { forms: alphabetical(fashionTypes[$('kind').value as keyof typeof fashionTypes]) }
    : specs[$('kind').value as keyof typeof specs] || specs.Other
  const optionList = (values: string[]) => '<option value="">Not specified</option>' + opts(values)
  $('format').innerHTML = optionList(spec.forms)
  if ($('kind').value === 'Eyebrow') {
    $('format').innerHTML =
      optionList([]) +
      '<optgroup label="Definition">' +
      opts(browDefinition) +
      '</optgroup><optgroup label="Styling">' +
      opts(browStyling) +
      '</optgroup>'
    $('format').value =
      p?.format === 'Gel'
        ? 'Tinted gel'
        : p?.format === 'Palette' || (p?.format === 'Powder' && (p?.shades?.length ?? 0) > 1)
          ? 'Powder palette'
          : p?.format || ''
  } else $('format').value = p?.format ?? ($('kind').value === 'Aegyo sal' ? 'Palette' : '')
  const property = propertyFor($('kind').value, $('format').value)
  $('detailName').textContent = property.detail
  $('detail').innerHTML = optionList(property.values)
  $('detail').value = p?.detail || ''
  const fragrance = !session.fashion && $('kind').value === 'Fragrances'
  $('detailField').hidden = session.fashion || fragrance
  $('scentPicker').hidden = !fragrance
  $('scentMenu').open = false
  if (fragrance) {
    const selected = scentFamilies({ ...p, kind: 'Fragrances' })
    $('scentChoices').innerHTML = specs.Fragrances.values
      .map(
        (v) =>
          '<label><input type=checkbox value="' +
          v +
          '"' +
          (selected.includes(v) ? ' checked' : '') +
          '>' +
          v +
          '</label>',
      )
      .join('')
    summarizeScents()
  }
  syncFormat()
}

export function syncFormat() {
  const pans = editorPans(),
    scent = $('kind').value === 'Fragrances'
  $('scentFields').hidden = $('scentFields').disabled = !scent
  $('fashionFields').hidden = !session.fashion
  const clearBrow = $('kind').value === 'Eyebrow' && $('format').value === 'Clear gel'
  const fixed = clearFormat($('kind').value, $('format').value)
  $('clearField').hidden = scent || session.fashion
  $('pauseField').hidden = session.fashion
  if (fixed) $('colourless').checked = true
  $('colourless').disabled = session.hubbyMode || fixed
  const clear = !scent && !session.fashion && $('colourless').checked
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
  const setting = $('kind').value === settingKind
  $('clearOptions').hidden = !clear || setting
  $('clearTexture').onchange!(new Event('change'))
  $('shadeEdits').classList.toggle('productFinish', setting)
  $('finishHelp').hidden = setting
  if (setting) $('bulkFinish').open = false
  $('categoryHelp').textContent = clear
    ? 'Applies without colour. No shade sampling needed.'
    : $('kind').value === 'Face primer'
      ? 'Sample the tint, or select Clear / colourless if the primer dries clear.'
      : $('kind').value === 'Aegyo sal'
        ? pans
          ? 'Scan the palette or tap each pan. Set each finish to distinguish soft shadows from sparkle.'
          : 'Sample each shade separately. For a dual-ended pencil, add both ends.'
        : $('kind').value === 'Mascara'
          ? 'Choose the type and effect. Leave clear products without a shade. Add a swatch for coloured mascara.'
          : clearBrow
            ? 'Clear gel needs no colour. Choose its hold and add a product photo.'
            : $('kind').value === 'Eyebrow' && $('format').value === 'Wax'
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
  session.photoAction = editingBrowPans() || !$('entries').children.length ? 'add' : 'select'
  showTiers()
  draw()
}

export const allFinishes = alphabetical(new Set([...finishes, ...specs[settingKind].values]))
export function bindEditorOptions(signal: AbortSignal) {
  $('scentChoices').onchange = summarizeScents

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

  $('colourless').onchange = syncFormat

  $('kind').onchange = () => {
    $('colourless').checked = false
    $('clearTexture').value = ''
    syncDetails()
    if (session.fashion) updateCut()
    refreshFormat()
  }

  $('format').onchange = () => {
    if (session.fashion) updateCut()
    if ($('colourless').disabled && !session.hubbyMode) $('colourless').checked = false
    const property = propertyFor($('kind').value, $('format').value)
    if ($('detailName').textContent !== property.detail) syncDetails({ format: $('format').value })
    else syncFormat()
    refreshFormat()
  }

  configureCollection()

  $('seasonFilter').innerHTML = opts(['All seasons', ...seasons])

  $('finish').innerHTML = opts(['All finishes', ...allFinishes])
}
