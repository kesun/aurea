import { isLashProduct, settingKind } from '../domain/products.ts'
import { aesthetics } from '../domain/makeupGuide.ts'
import { selectMakeupShades } from './makeup.ts'
// Chance per category, independent of the number of products or shades owned.
function rates(Goth: number, Y2K: number, Bold: number, Natural: number, softGlam: number, Coquette: number) {
  return { Goth, Y2K, Bold, Natural, 'Soft glam': softGlam, Coquette }
}
const routineRates: Record<string, ReturnType<typeof rates>> = {
  //                      Goth Y2K Bold Natural Soft glam Coquette
  'Face primer': rates(42, 24, 44, 8, 48, 22),
  Foundation: rates(75, 48, 68, 22, 78, 50),
  Concealer: rates(58, 48, 60, 55, 72, 55),
  Contour: rates(68, 32, 55, 7, 52, 15),
  Blush: rates(26, 70, 70, 70, 83, 97),
  'Highlighter/Illuminator': rates(32, 74, 65, 16, 64, 57),
  Eyebrow: rates(80, 56, 72, 52, 76, 55),
  Eyeshadow: rates(94, 82, 94, 32, 91, 74),
  Eyeliner: rates(97, 71, 85, 13, 56, 46),
  'Aegyo sal': rates(6, 29, 16, 9, 21, 55),
  Mascara: rates(87, 77, 89, 65, 90, 85),
  Lip: rates(90, 94, 92, 68, 88, 91),
  [settingKind]: rates(48, 32, 54, 12, 56, 29),
}

export function createCombo(...args: Parameters<typeof selectMakeupShades>) {
  const [, style, prior = [], random = Math.random, , , occasion] = args
  const candidates = selectMakeupShades(...args)
  if (!candidates.length) return candidates
  const theme = aesthetics[style].name
  const adjustment = ['Gala', 'Wedding', 'Party', 'Dinner'].includes(occasion || '')
    ? 10
    : occasion === 'Travel'
      ? -12
      : occasion === 'Work'
        ? -5
        : 0
  const group = (kind: string) => (isLashProduct(kind) ? 'Mascara' : kind)
  const chance = (kind: string) => routineRates[kind][theme]
  const brow = candidates.find((x) => x.clearBrow)?.clearBrow
  const finish = candidates[0].clearFinish
  const groups = new Set(candidates.map((x) => group(x.kind)))
  if (brow) groups.add('Eyebrow')
  if (finish) groups.add(settingKind)
  const keep = new Set<string>()
  for (const kind of groups) {
    if (random() * 100 < Math.min(99, chance(kind) + adjustment)) keep.add(kind)
  }
  for (const x of prior) if (!x.style && candidates.some((y) => y.key === x.key)) keep.add(group(x.kind))

  // Keep at least one wearable choice, even in a very small collection.
  const wearable = candidates
    .map((x) => group(x.kind))
    .filter((k) => k !== 'Face primer' && k !== settingKind)
  if (wearable.length && !wearable.some((k) => keep.has(k)))
    keep.add(wearable.reduce((best, k) => (chance(k) > chance(best) ? k : best)))
  if (!wearable.length) keep.add(group(candidates[0].kind))
  const face = ['Foundation', 'Concealer', 'Blush', 'Contour', 'Highlighter/Illuminator']
  if (wearable.length && !face.some((kind) => keep.has(kind))) {
    for (const kind of ['Face primer', settingKind])
      if (!prior.some((x) => !x.style && x.kind === kind)) keep.delete(kind)
  }
  const routine = candidates.filter((x) => keep.has(group(x.kind)))
  for (const x of routine) {
    delete x.clearBrow
    delete x.clearFinish
  }
  if (brow && keep.has('Eyebrow')) (routine.find((x) => x.kind === 'Eyebrow') || routine[0]).clearBrow = brow
  if (finish && keep.has(settingKind)) routine[0].clearFinish = finish
  return routine
}
