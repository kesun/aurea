import { useEditorDraft } from '../stores/editor.ts'
import { $, opts, finishes } from './controls.ts'
import type { PanRow, Point } from './types.ts'
import { session } from './session.ts'
import { switchTier } from './photos.ts'
import { settingKind } from '../../domain/products.ts'
import { unitLabel, editorPans, allFinishes } from './editorOptions.ts'
import {
  balanceCanvas,
  samplePan,
  validReference,
  whiteTables,
  adjustHex,
} from '../../engines/photography.ts'

export let canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D

export function selectShade(row: PanRow) {
  session.focusIndex = Array.from($('entries').children).indexOf(row)
  session.photoAction = 'select'
  if (row.point && row.tier !== session.activeTier && session.tiers[row.tier]) {
    return switchTier(row.tier, false, session.focusIndex)
  }
  draw()
}

function finishTargets(rows: PanRow[], scope: string) {
  return rows.filter((row) => {
    if (scope === 'unknown') return row.children[2].value === 'Unknown'
    if (scope === 'tier') return row.point && row.tier === session.activeTier
    if (scope === 'selected') return row.children[3].checked
    return scope === 'all'
  })
}

function updateBulk(message = '') {
  const rows = Array.from($('entries').children)
  $('bulkFinish').hidden = rows.length < 2 || useEditorDraft.getState().kind === settingKind
  $('tierScope').hidden = session.tiers.length < 2
  $('tierScope').textContent = 'Photo ' + (session.activeTier + 1)
  if (session.tiers.length < 2 && $('bulkScope').value === 'tier') $('bulkScope').value = 'all'
  const scope = $('bulkScope').value
  $('entries').classList.toggle('picking', $('bulkFinish').open && scope === 'selected')
  const n = finishTargets(rows, scope).length
  $('bulkApply').textContent = 'Apply to ' + n
  $('bulkApply').disabled = !n || !$('bulkType').value
  $('bulkNote').textContent =
    message ||
    (scope === 'selected'
      ? 'Tick the shades below.'
      : scope === 'unknown'
        ? 'Keeps finishes you already assigned.'
        : 'Replaces existing finishes in this group.')
}

export function shadeControls() {
  updateBulk()
  const rows = Array.from($('entries').children),
    selected = rows[session.focusIndex]
  for (const row of rows) row.classList.toggle('chosen', row === selected)
  $('photoTools').hidden = canvas.hidden || session.choosing
  $('sampleAgain').disabled = !selected
  $('sampleAgain').textContent =
    session.photoAction === 'move'
      ? 'Cancel resample'
      : 'Resample ' + (selected ? unitLabel(session.focusIndex, rows.length, editorPans()) : 'shade')
  $('sampleAgain').setAttribute('aria-pressed', String(session.photoAction === 'move'))
  $('newPan').setAttribute('aria-pressed', String(session.photoAction === 'add'))
  $('tip').textContent = session.hubbyMode
    ? canvas.hidden
      ? ''
      : 'Select a shade to locate it in the photo.'
    : session.choosing
      ? ''
      : canvas.hidden
        ? 'Select a shade below to edit its colour or finish.'
        : session.photoAction === 'move'
          ? 'Tap the photo to replace the selected colour. The finish stays the same.'
          : !editorPans()
            ? session.photoAction === 'add'
              ? 'Tap a swatch to sample a shade.'
              : 'Select a shade and use Resample to change its colour.'
            : session.photoAction === 'add'
              ? 'Tap a new pan to add it. Tap an existing pan to select it.'
              : 'Tap a pan or its number to select it. Choose Resample to change its colour.'
  showMatches()
}

export function entry(
  s: {
    c: string
    f: string
    n?: string
    point?: Point | null
    tier?: number
    area?: number
    manual?: boolean
    raw?: string
  } = { c: '#bc7772', f: 'Unknown' },
  highlight = false,
) {
  let row = document.createElement('div') as PanRow
  row.className = 'entry'
  row.point = s.point ?? undefined
  row.tier = s.tier ?? 0
  row.innerHTML =
    '<input aria-label="Shade colour" type=color value="' +
    s.c +
    '"><div><span class=panNumber></span><input class=panName type=text maxlength=100 hidden></div><select aria-label="Finish">' +
    opts(allFinishes) +
    '</select><input type=checkbox class=mark aria-label="Select shade for bulk finish"><button type=button aria-label="Remove shade">×</button>'
  row.panName = row.querySelector<HTMLInputElement>('.panName')!
  row.panName.value = /^(Pan|Shade) [0-9]+$/.test(s.n || '') ? '' : s.n || ''
  row.children[2].value = s.f

  row.children[2].onchange = row.children[3].onchange = () => updateBulk()

  ;(row.lastChild as HTMLButtonElement).onclick = () => {
    row.remove()
    session.focusIndex = -1
    session.photoAction = 'select'
    draw()
  }
  row.manual = s.manual === true
  row.raw = typeof s.raw === 'string' && /^#[a-f0-9]{6}$/i.test(s.raw) ? s.raw : undefined
  row.children[0].oninput = () => {
    row.manual = true
    row.raw = undefined
    draw()
    showMatches()
  }
  row.area =
    typeof s.area === 'number' && Number.isFinite(s.area) && s.area > 0 && s.area <= 0.13
      ? s.area
      : Number($('area').value)
  row.onfocusin = (e: Event) => {
    if (e.target !== row.children[3]) selectShade(row)
  }
  row.onclick = (e) => {
    if (
      e.target !== row.children[3] &&
      e.target !== row.lastChild &&
      row !== $('entries').children[session.focusIndex]
    )
      selectShade(row)
  }
  if (highlight) row.classList.add('chosen')
  $('entries').append(row)
}

export const corrected = document.createElement('canvas')

let comparing = false

export function updateBalance(message = '') {
  const ref = session.choosing ? session.pendingRef : session.whiteRef
  $('lumina').hidden = session.choosing
  $('wbStart').hidden = session.choosing
  $('wbCancel').hidden = !session.choosing
  comparing = false
  $('compare').textContent = 'Show original'
  $('compare').hidden = !session.pendingRef
  $('wbApply').hidden = !session.pendingRef
  $('wbClear').hidden = session.choosing || !session.whiteRef
  $('wbInfo').textContent =
    message ||
    (session.choosing
      ? session.pendingRef
        ? 'Preview only. Apply to update photo shades, or tap another reference.'
        : 'Tap a matte grey or white patch in the same light as your makeup. Avoid glare and shadows.'
      : session.whiteRef
        ? 'White balance on · Manually chosen colours stay unchanged.'
        : 'Auréa looks for the Lumina card in new photos. Keep the QR marker, colour patches and grey square visible.')
  if (ref) balanceCanvas(session.original, corrected, ref)
  draw()
}

export function chooseWhite(x: number, y: number) {
  const radius = Math.max(1, Math.round(Math.min(canvas.width, canvas.height) * 0.014))
  const patch = samplePan(session.original.getContext('2d')!, x, y, radius)
  session.pendingRef = null
  if (patch.mixed || !validReference(patch.balanced)) {
    updateBalance(
      'Try an evenly lit grey or white patch. This area is too dark, bright, colourful or uneven.',
    )
    return
  }
  session.pendingRef = patch.balanced
  updateBalance()
}

function applyWhite(ref: string | null) {
  const tables = ref && whiteTables(ref)
  for (const row of $('entries').children) {
    if ((row.tier ?? 0) !== session.activeTier || !row.point || row.manual) continue
    row.raw ??= row.children[0].value
    row.children[0].value = tables ? adjustHex(row.raw, tables) : row.raw
  }
  showMatches()
  session.whiteRef = ref
  if (session.tiers[session.activeTier]) session.tiers[session.activeTier].whiteRef = ref
  session.choosing = false
  session.pendingRef = null
  updateBalance()
}

function showMatches() {
  const rows = Array.from($('entries').children)
  const count = rows.filter((row) => row.classList.contains('matched')).length
  const panel = $('panMatches')
  panel.innerHTML = rows.length
    ? '<b>' + (count ? count + (count === 1 ? ' match' : ' matches') + ' \u00b7 ' : '') + 'Select a shade</b>'
    : ''
  rows.forEach((row, i) => {
    const label = unitLabel(i, rows.length, editorPans())
    const number = row.children[1].firstElementChild as HTMLElement
    number.textContent = label
    number.hidden = editorPans()
    row.panName.hidden = !editorPans()
    row.panName.placeholder = label
    row.panName.setAttribute('aria-label', label + ' name (optional)')
    row.children[0].setAttribute('aria-label', label + ' colour')
    row.children[2].setAttribute('aria-label', label + ' finish')
    row.children[3].setAttribute('aria-label', 'Select ' + label)
    ;(row.lastChild as HTMLButtonElement).setAttribute('aria-label', 'Remove ' + label)
    const button = document.createElement('button')
    button.type = 'button'
    button.classList.toggle('matched', row.classList.contains('matched'))
    button.setAttribute('aria-pressed', String(i === session.focusIndex))
    const swatch = document.createElement('i')
    swatch.style.setProperty('--swatch', row.children[0].value)
    const tier = session.tiers.length > 1 && row.point ? 'Photo ' + (row.tier + 1) : ''
    if (session.hubbyMode) {
      const text = document.createElement('span'),
        meta = document.createElement('small')
      text.textContent = label
      const finish = row.children[2].value
      meta.textContent = [finish === 'Unknown' ? '' : finish, tier].filter(Boolean).join(' / ')
      if (meta.textContent) text.append(meta)
      button.append(swatch, text)
    } else button.append(swatch, label + (tier ? ' / ' + tier : ''))
    button.onclick = async () => {
      await selectShade(row)
      if (!session.hubbyMode) row.scrollIntoView({ block: 'nearest' })
      else if (row.point && !canvas.hidden) canvas.scrollIntoView({ block: 'nearest' })
    }
    panel.append(button)
  })
}

export function ring(point: Point, radius: number, ctx = canvas.getContext('2d')!) {
  ctx.beginPath()
  ctx.arc(...point, radius, 0, 2 * Math.PI)
  ctx.lineWidth = Math.max(2, radius * 0.16)
  ctx.strokeStyle = '#432732'
  ctx.stroke()
  ctx.lineWidth /= 2
  ctx.strokeStyle = 'white'
  ctx.stroke()
}

export function draw(auto = false) {
  shadeControls()
  $('picker').hidden = true
  if (canvas.hidden) return
  if (!session.openPhoto || !canvas.width) return
  ctx.drawImage(
    !comparing && (session.choosing ? session.pendingRef : session.whiteRef) ? corrected : session.original,
    0,
    0,
  )
  if (session.choosing) return
  let row = $('entries').children[session.focusIndex],
    point = row?.tier === session.activeTier ? row.point : null

  for (const other of document.querySelectorAll<PanRow>('#entries .matched')) {
    if (other !== row && other.tier === session.activeTier && other.point)
      ring(other.point, Math.max(1, Math.round(Math.min(canvas.width, canvas.height) * other.area)))
  }
  if (!point) return
  if (session.hubbyMode) {
    ring(point, Math.max(1, Math.round(Math.min(canvas.width, canvas.height) * row.area)))
    return
  }
  $('picker').hidden = false
  $('area').querySelector('[data-scan]')?.remove()
  if (![0.015, 0.038, 0.075].includes(row.area!)) {
    const opt = new Option('Detected area', String(row.area))
    opt.dataset.scan = '1'
    $('area').append(opt)
  }
  $('area').value = String(row.area)
  const radius = Math.max(1, Math.round(Math.min(canvas.width, canvas.height) * row.area))
  const picked = samplePan(session.original.getContext('2d')!, ...point, radius)
  const tables = session.whiteRef && whiteTables(session.whiteRef)
  function setSample(key: string) {
    row.manual = false
    row.raw = picked[key as 'balanced' | 'direct']
    row.children[0].value = tables ? adjustHex(row.raw!, tables) : row.raw!
  }
  if (auto === true) {
    setSample('balanced')
    showMatches()
  }
  $('pickName').textContent =
    unitLabel(session.focusIndex, $('entries').children.length, editorPans()) + ' · ' + row.children[0].value
  for (const key of ['balanced', 'direct']) {
    const button = $(key)
    const colour = tables
      ? adjustHex(picked[key as 'balanced' | 'direct'], tables)
      : picked[key as 'balanced' | 'direct']
    ;(button.firstChild as HTMLElement).style.background = colour
    button.setAttribute('aria-pressed', String(row.children[0].value === colour))
    button.onclick = () => {
      setSample(key)
      draw()
      showMatches()
    }
  }
  $('quality').textContent = picked.mixed
    ? 'Mixed colours in the circle. Try a smaller area for edges or a wider area for a shadow.'
    : 'Balanced uses the circle. At tap uses the centre pixel.'
  ring(point, radius)
}

export function balanceSelection() {
  const row = $('entries').children[session.focusIndex]
  if (!row?.point || canvas.hidden) return
  row.area = Number($('area').value)
  draw(true)
}

export function resetPicker() {
  $('picker').hidden = true
}
export function bindSampling() {
  canvas = $('photo')
  ctx = canvas.getContext('2d', { willReadFrequently: true })!
  $('bulkType').innerHTML = '<option value="">Choose finish</option>' + opts(finishes)

  $('scanFinish').innerHTML = opts(['Unknown', ...finishes.filter((f) => f !== 'Unknown')])

  $('bulkScope').onchange = $('bulkType').onchange = $('bulkFinish').ontoggle = () => updateBulk()

  $('bulkApply').onclick = () => {
    const type = $('bulkType').value
    if (!finishes.includes(type)) return
    const rows = finishTargets(Array.from($('entries').children), $('bulkScope').value)
    for (const row of rows) row.children[2].value = type
    updateBulk(
      'Applied ' +
        type +
        ' to ' +
        rows.length +
        (rows.length === 1 ? ' shade.' : ' shades.') +
        ' Save the product to keep changes.',
    )
  }

  $('sampleAgain').onclick = () => {
    session.photoAction = session.photoAction === 'move' ? 'select' : 'move'
    shadeControls()
  }

  $('newPan').onclick = () => {
    session.photoAction = session.photoAction === 'add' ? 'select' : 'add'
    shadeControls()
  }

  $('compare').onclick = () => {
    comparing = !comparing
    $('compare').textContent = comparing ? 'Show correction' : 'Show original'
    draw()
  }

  $('wbStart').onclick = () => {
    session.choosing = true
    session.pendingRef = null
    updateBalance()
  }

  $('wbCancel').onclick = () => {
    session.choosing = false
    session.pendingRef = null
    updateBalance()
  }

  $('wbApply').onclick = () => applyWhite(session.pendingRef)

  $('wbClear').onclick = () => applyWhite(null)

  $('area').onchange = balanceSelection
}
