import { settingKind } from '../../domain/products.ts'
import type { LookPick } from './types.ts'
import { lookKey } from './playground.ts'
import { session } from './session.ts'
import { $ } from './controls.ts'

export const lookAreas = {
  Eyes: ['Eyeshadow', 'Aegyo sal', 'Eyeliner', 'Mascara', 'Eyebrow'],
  Face: [
    'Face primer',
    'Foundation',
    'Concealer',
    'Blush',
    'Contour',
    'Highlighter/Illuminator',
    settingKind,
  ],
  Lips: ['Lip'],
  Other: ['Other'],
}

// Weights describe relative coverage within one area, never product data.
export const amount = (x: LookPick) =>
  Number.isFinite(x.weight) ? Math.min(100, Math.max(1, x.weight!)) : 30

function weightedLook(original: LookPick[], index: number, value: number, other = -1) {
  const total = other < 0 ? 0 : amount(original[index]) + amount(original[other])
  const weight = Math.max(1, total - 100, Math.min(100, other < 0 ? 100 : total - 1, value))
  const next = original.slice()
  next[index] = { ...original[index], weight }
  if (other >= 0) next[other] = { ...original[other], weight: total - weight }
  return next
}

export function saveLook() {
  try {
    sessionStorage.setItem(lookKey, JSON.stringify(session.look))
  } catch {}
}

function previewWeights(next: LookPick[]) {
  for (const group of document.querySelectorAll('#lookStrip .lookGroup')) {
    let sum = 0
    for (const btn of group.querySelectorAll<HTMLElement>('[data-drop]')) {
      const weight = amount(next[Number(btn.dataset.drop)])
      btn.style.flexGrow = String(weight)
      sum += weight
    }
    ;(group as HTMLElement).style.flexGrow = String(sum)
  }
  for (const slider of document.querySelectorAll('#lookList [data-weight]')) {
    ;(slider as HTMLInputElement).valueAsNumber = amount(next[Number((slider as HTMLElement).dataset.weight)])
  }
}

function commitWeights(next: LookPick[]) {
  session.previousLook = session.look
  session.look = next
  $('undoLook').disabled = false
  $('evenLook').disabled = false
  saveLook()
}

let sizing: {
  a: number
  b: number
  left: number
  right: number
  id: number
  x: number
  original: LookPick[]
  next?: LookPick[]
} | null = null
export function bindCoverage(signal: AbortSignal) {
  const ribbon = $('lookStrip')
  if (typeof ResizeObserver === 'function') {
    const bar = $('lookStrip').parentElement!
    const observer = new ResizeObserver(() => {
      $('studio').style.setProperty('--look-offset', bar.offsetHeight + 22 + 'px')
    })
    observer.observe(bar)
    signal.addEventListener('abort', () => observer.disconnect())
  }

  ribbon.onpointerdown = (e) => {
    const handle = (e.target as HTMLElement).closest<HTMLElement>('.lookGrip')
    if (!handle || !e.isPrimary || e.button !== 0) return
    const a = Number(handle.dataset.left),
      b = Number(handle.dataset.right)
    const width = (i: number) =>
      ribbon.querySelector('[data-drop="' + i + '"]')!.getBoundingClientRect().width
    const left = width(a),
      right = width(b)
    handle.setPointerCapture(e.pointerId)
    sizing = { a, b, id: e.pointerId, x: e.clientX, left, right, original: session.look }
  }

  ribbon.onpointermove = (e) => {
    if (!sizing || sizing.id !== e.pointerId || sizing.original !== session.look) return
    const { a, b, x, left, right } = sizing
    const delta = Math.max(26 - left, Math.min(right - 26, e.clientX - x))
    const value =
      amount(session.look[a]) + (delta * (amount(session.look[a]) + amount(session.look[b]))) / (left + right)
    sizing.next = weightedLook(session.look, a, value, b)
    previewWeights(sizing.next)
  }

  ribbon.onpointerup = (e) => {
    if (sizing?.id !== e.pointerId) return
    if (sizing.original === session.look && sizing.next) commitWeights(sizing.next)
    sizing = null
  }

  ribbon.onlostpointercapture = ribbon.onpointercancel = (e) => {
    if (sizing?.id !== e.pointerId) return
    sizing = null
    previewWeights(session.look)
  }

  $('lookList').oninput = (e) => {
    const i = (e.target as HTMLInputElement).dataset.weight
    if (i !== undefined)
      previewWeights(weightedLook(session.look, Number(i), (e.target as HTMLInputElement).valueAsNumber))
  }

  $('lookList').onchange = (e) => {
    const i = (e.target as HTMLInputElement).dataset.weight
    if (i !== undefined)
      commitWeights(weightedLook(session.look, Number(i), (e.target as HTMLInputElement).valueAsNumber))
  }
}
