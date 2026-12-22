import { aestheticWeight } from '../domain/style.ts'
import { previousAccessories } from '../domain/hairAccessories.ts'
import { availableForStyling, hairAffinity } from './styling.ts'
import { hairCatalogue, regular, oversized, jumbo } from '../domain/hairstyles.ts'
import type { Item } from '../shared/inventory.ts'
const clips = ['Barrette', 'Snap clip', 'Alligator clip', 'Duckbill clip', 'Clip']
const pins = ['Pin', 'Bobby pin', 'U-pin', 'Spin pin']
const smallClips = ['Snap clip', 'Alligator clip', 'Duckbill clip', 'Clip', 'Claw clip']
const decorations: Record<string, string> = {
  miniButterfly: 'Butterfly',
  bow: 'Bow',
  ribbon: 'Ribbon',
  butterfly: 'Butterfly',
  flower: 'Flower',
  pearl: 'Pearl',
  jumbo: 'Lace',
  oversized: 'Lace',
  jumboAccent: 'Lace',
  oversizedAccent: 'Lace',
}
const kitTypes: Record<string, string[]> = {
  bar: clips,
  band: ['Headband', 'Elastic headband'],
  pin: pins,
  tie: ['Elastic', regular, 'Spiral hair tie', 'Hair bungee'],
  miniTie: ['Elastic'],
  bow: ['Ribbon', ...clips, 'Claw clip'],
  oversized: [oversized],
  jumbo: [jumbo],
  oversizedAccent: [oversized, regular],
  jumboAccent: [jumbo, oversized, regular],
  ribbon: ['Ribbon', ...clips],
  claw: ['Claw clip'],
  pearl: pins,
  cuff: ['Hair cuff'],
  comb: ['Comb'],
  butterfly: [...clips, 'Claw clip'],
  flower: [...clips, 'Claw clip', 'Comb', ...pins],
  scarf: ['Scarf'],
  smallClaw: ['Claw clip', 'Clip'],
  mini: smallClips,
  miniButterfly: smallClips,
  banana: ['Banana clip'],
  stick: ['Hair stick', 'Hair fork'],
}
function previous(p: Item) {
  if (p.kind === 'Hair accessories' && p.format && Object.hasOwn(previousAccessories, p.format))
    return previousAccessories[p.format]
}
export function accessoryType(p: Item) {
  if (p.kind === 'Scarves' && p.attributes?.['Hair friendly'] === 'Yes') return 'Scarf'
  if (p.kind !== 'Hair accessories') return
  const old = previous(p)
  const type = old?.type ?? p.format
  if (type === regular) {
    const size = old?.size ?? p.size
    if (/\bjumbo\b/i.test(size)) return jumbo
    if (/\boversized\b/i.test(size)) return oversized
  }
  return type
}
export function kitOptions(code: string) {
  return kitTypes[code.replace(/\d+$/, '')]
}
export function matchKit(style: (typeof hairCatalogue)[number], inventory: Item[], focus = '') {
  const stock = inventory.flatMap((p) => {
    const type = accessoryType(p)
    if (!type || !availableForStyling(p)) return []
    const decoration = p.attributes?.Decoration ?? previous(p)?.decoration
    const mini = /\bmini\b/i.test(previous(p)?.size ?? (p.collection === 'fashion' ? p.size : ''))
    return [{ p, type, decoration, mini, left: p.quantity || 1 }]
  })
  const matched: { p: Item; count: number; optional: boolean }[] = [],
    missing = []
  const accents = style.extra && kitOptions(style.extra)
  let tiesWithScrunchies = 0
  for (const code of [...style.needs, style.extra].filter(Boolean)) {
    const key = code.replace(/\d+$/, '')
    const types =
      key === 'tie' && accents && accents.includes(regular)
        ? [...accents, ...kitTypes.tie.filter((type) => type !== regular)]
        : kitTypes[key]
    const optional = code === style.extra
    let need = Number(code.slice(key.length)) || 1
    if (optional && types.includes(regular)) {
      need -= tiesWithScrunchies
      if (need <= 0) continue
    }
    const small = ['mini', 'miniButterfly', 'smallClaw'].includes(key)
    const score = (x: (typeof stock)[number]) =>
      10 * aestheticWeight(x.p, focus) +
      (x.decoration && x.decoration === decorations[key] ? 15 : 0) +
      (small && x.mini ? 6 : 0) +
      hairAffinity(x.p, style) +
      (x.left >= need ? 2 : 0) -
      types.indexOf(x.type)
    const eligible = stock
      .filter((x) => {
        const hold = x.p.attributes?.Hold
        if (!types.includes(x.type) || !x.left) return false
        if (
          ['bow', 'ribbon'].includes(key) &&
          x.type !== 'Ribbon' &&
          x.decoration !== 'Bow' &&
          x.decoration !== 'Ribbon'
        )
          return false
        if (small && hold === 'Full updo') return false
        if (!optional && hold === 'Decorative' && key !== 'oversized' && key !== 'jumbo') return false
        if (['claw', 'banana'].includes(key) && (hold === 'Small section' || x.mini)) return false
        return true
      })
      .sort((a, b) => {
        if (types.includes(regular) && a.type !== b.type) return types.indexOf(a.type) - types.indexOf(b.type)
        return score(b) - score(a)
      })
    for (const x of eligible) {
      const count = Math.min(need, x.left)
      if (key === 'tie' && [regular, oversized, jumbo].includes(x.type)) tiesWithScrunchies += count
      matched.push({ p: x.p, count, optional })
      x.left -= count
      need -= count
      if (!need) break
    }
    if (need && !optional)
      missing.push((need > 1 ? need + ' × ' : '') + (key === 'claw' ? 'Large claw clip' : kitTypes[key][0]))
  }
  return { matched, missing }
}
