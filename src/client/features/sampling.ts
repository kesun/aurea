import { shadeRows, useShades, patchShade } from '../stores/shades.ts'

import { $ } from './controls.ts'
import type { PanRow, Point } from './types.ts'
import { session } from './session.ts'
import { switchTier } from './photos.ts'

import { unitLabel, editorPans } from './editorOptions.ts'
import {
  balanceCanvas,
  samplePan,
  validReference,
  whiteTables,
  adjustHex,
} from '../../engines/photography.ts'

export let canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D

export function selectShade(row: PanRow) {
  session.focusIndex = shadeRows().findIndex((x) => x.id === row.id)
  session.photoAction = 'select'
  if (row.point && row.tier !== session.activeTier && session.tiers[row.tier]) {
    return switchTier(row.tier, false, session.focusIndex)
  }
  draw()
}

export function shadeControls() {
  useShades.setState({ focus: session.focusIndex, tier: session.activeTier, photos: session.tiers.length })
  const rows = shadeRows(),
    selected = rows[session.focusIndex]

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
}

let nextShadeId = 0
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
  matched = false,
) {
  const row: PanRow = {
    id: ++nextShadeId,
    c: s.c,
    f: s.f,
    n: /^(Pan|Shade) [0-9]+$/.test(s.n || '') ? '' : s.n || '',
    point: s.point ?? undefined,
    tier: s.tier ?? 0,
    manual: s.manual === true,
    matched,
    marked: false,
    raw: typeof s.raw === 'string' && /^#[a-f0-9]{6}$/i.test(s.raw) ? s.raw : undefined,
    area:
      typeof s.area === 'number' && Number.isFinite(s.area) && s.area > 0 && s.area <= 0.13
        ? s.area
        : Number($('area').value),
  }
  useShades.setState(({ rows }) => ({ rows: [...rows, row] }))
  return row
}

export function removeShade(id: number) {
  useShades.setState(({ rows }) => ({ rows: rows.filter((r) => r.id !== id) }))
  session.focusIndex = -1
  session.photoAction = 'select'
  draw()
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
  useShades.setState(({ rows }) => ({
    rows: rows.map((row) => {
      if (row.tier !== session.activeTier || !row.point || row.manual) return row
      const raw = row.raw ?? row.c
      return { ...row, raw, c: tables ? adjustHex(raw, tables) : raw }
    }),
  }))
  session.whiteRef = ref
  if (session.tiers[session.activeTier]) session.tiers[session.activeTier].whiteRef = ref
  session.choosing = false
  session.pendingRef = null
  updateBalance()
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
  let row = shadeRows()[session.focusIndex],
    point = row?.tier === session.activeTier ? row.point : null

  for (const other of shadeRows().filter((r) => r.matched)) {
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
    const raw = picked[key as 'balanced' | 'direct']
    row = { ...row, raw, manual: false, c: tables ? adjustHex(raw, tables) : raw }
    patchShade(row.id, row)
  }
  if (auto === true) {
    setSample('balanced')
  }
  $('pickName').textContent = unitLabel(session.focusIndex, shadeRows().length, editorPans()) + ' · ' + row.c
  for (const key of ['balanced', 'direct']) {
    const button = $(key)
    const colour = tables
      ? adjustHex(picked[key as 'balanced' | 'direct'], tables)
      : picked[key as 'balanced' | 'direct']
    ;(button.firstChild as HTMLElement).style.background = colour
    button.setAttribute('aria-pressed', String(row.c === colour))
    button.onclick = () => {
      setSample(key)
      draw()
    }
  }
  $('quality').textContent = picked.mixed
    ? 'Mixed colours in the circle. Try a smaller area for edges or a wider area for a shadow.'
    : 'Balanced uses the circle. At tap uses the centre pixel.'
  ring(point, radius)
}

export function balanceSelection() {
  const row = shadeRows()[session.focusIndex]
  if (!row?.point || canvas.hidden) return
  patchShade(row.id, { area: Number($('area').value) })
  draw(true)
}

export function resetPicker() {
  $('picker').hidden = true
}
export function bindSampling() {
  canvas = $('photo')
  ctx = canvas.getContext('2d', { willReadFrequently: true })!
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
