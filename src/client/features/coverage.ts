import { falseLashes, settingKind } from '../../domain/products.ts'
import type { LookPick } from './types.ts'

export const lookAreas = {
  Eyes: ['Eyeshadow', 'Aegyo sal', 'Eyeliner', 'Mascara', falseLashes, 'Eyebrow'],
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

export function weightedLook(original: LookPick[], index: number, value: number, other = -1) {
  const total = other < 0 ? 0 : amount(original[index]) + amount(original[other])
  const weight = Math.max(1, total - 100, Math.min(100, other < 0 ? 100 : total - 1, value))
  const next = original.slice()
  next[index] = { ...original[index], weight }
  if (other >= 0) next[other] = { ...original[other], weight: total - weight }
  return next
}

export function resizePair(look: LookPick[], a: number, b: number, left: number, right: number, dx: number) {
  const delta = Math.max(26 - left, Math.min(right - 26, dx))
  return weightedLook(
    look,
    a,
    amount(look[a]) + (delta * (amount(look[a]) + amount(look[b]))) / (left + right),
    b,
  )
}
