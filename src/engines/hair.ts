import { aestheticMatch } from '../domain/style.ts'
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
}
const kitTypes: Record<string, string[]> = {
  bar: clips,
  band: ['Headband', 'Elastic headband'],
  pin: pins,
  tie: ['Elastic', regular, 'Spiral hair tie', 'Hair bungee'],
  miniTie: ['Elastic'],
  bow: ['Ribbon', ...clips, 'Claw clip'],
  oversized: [oversized, regular],
  jumbo: [jumbo, oversized, regular],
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
// Everyday tools are on hand even when they are not wardrobe items.
const basics = new Set(['pin', 'tie', 'miniTie', 'mini'])
export function matchKit(
  style: (typeof hairCatalogue)[number],
  inventory: Item[],
  focus: string[] = [],
  pairing: (item: Item) => number = () => 0,
) {
  const stock = inventory.flatMap((p) => {
    const type = accessoryType(p)
    if (!type || !availableForStyling(p)) return []
    const old = previous(p)
    const decoration = p.attributes?.Decoration ?? old?.decoration
    const mini = /\b(mini|small)\b/i.test(old?.size ?? (p.collection === 'fashion' ? p.size : ''))
    return [{ p, type, decoration, mini }]
  })
  const matched: { p: Item; count: number; optional: boolean }[] = []
  const missing: string[] = []
  for (const code of [...style.needs, style.extra].filter(Boolean)) {
    const key = code.replace(/\d+$/, '')
    const optional = code === style.extra
    if (!optional && basics.has(key)) continue
    const types = kitTypes[key]
    const count = Number(code.slice(key.length)) || 1
    const small = ['mini', 'miniButterfly', 'smallClaw'].includes(key)
    let best: Item | undefined
    let bestScore = -Infinity
    for (const { p, type, decoration, mini } of stock) {
      // A repeated accent must be a complete group of the same inventory item.
      if (!types.includes(type) || (p.quantity ?? 1) < count || matched.some((m) => m.p.uid === p.uid))
        continue
      const hold = p.attributes?.Hold
      if (!optional && hold === 'Decorative') continue
      if (small && hold === 'Full updo') continue
      if (['claw', 'banana'].includes(key) && (hold === 'Small section' || mini)) continue
      if (
        ['bow', 'ribbon'].includes(key) &&
        type !== 'Ribbon' &&
        decoration !== 'Bow' &&
        decoration !== 'Ribbon'
      )
        continue
      const ornament = decorations[key]
      if (ornament && !types.includes(regular) && !['bow', 'ribbon'].includes(key) && decoration !== ornament)
        continue
      const fit = pairing(p)
      if (optional && fit < 0) continue
      const score =
        fit +
        5 * aestheticMatch(p, (t) => focus.includes(t)) +
        hairAffinity(p, style) +
        (ornament && decoration === ornament ? 3 : 0) +
        (small && mini ? 3 : 0) -
        types.indexOf(type)
      if (score > bestScore) {
        bestScore = score
        best = p
      }
    }
    if (best) matched.push({ p: best, count, optional })
    else if (!optional) missing.push(key === 'claw' ? 'Large claw clip' : types[0])
  }
  const accent = matched.find((m) => m.optional)
  const illustrated =
    accent &&
    (!kitOptions(style.extra).includes(regular) ||
      (accent.p.attributes?.Decoration ?? previous(accent.p)?.decoration) === 'Lace')
  const name = illustrated ? style.name : (style.plainName ?? style.name)
  return { name, matched, missing, tip: accent ? undefined : style.plainTip }
}
