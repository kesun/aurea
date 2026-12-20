import { hairCatalogue, regular, oversized, jumbo } from '../domain/hairstyles.ts'
import type { Item } from '../shared/inventory.ts'
export const kitTypes: Record<string, string[]> = {
  bar: ['Barrette', 'Snap clip', 'Bow', 'Flower clip', 'Butterfly clip'],
  band: ['Headband'],
  pin: ['Bobby pin', 'Hairpin', 'U-pin'],
  tie: ['Elastic', regular],
  miniTie: ['Elastic'],
  bow: ['Bow', 'Ribbon'],
  oversized: [oversized],
  jumbo: [jumbo],
  oversizedAccent: [oversized, regular],
  jumboAccent: [jumbo, oversized, regular],
  ribbon: ['Ribbon', 'Bow'],
  claw: ['Claw clip'],
  pearl: ['Pearl pin', 'Hairpin'],
  cuff: ['Hair cuff'],
  comb: ['Comb', 'Flower clip'],
  butterfly: ['Butterfly clip', 'Barrette', 'Bow', 'Flower clip'],
  flower: ['Flower clip', 'Barrette'],
  scarf: ['Scarf'],
  smallClaw: ['Claw clip', 'Mini clip'],
  mini: ['Butterfly clip', 'Mini clip', 'Snap clip'],
  banana: ['Banana clip'],
  stick: ['Hair stick'],
}
export function accessoryType(p: Item) {
  if (p.kind === 'Scarves' && p.attributes?.['Hair friendly'] === 'Yes') return 'Scarf'
  if (p.kind === 'Hair accessories') return p.format
}
export function kitOptions(code: string) {
  return kitTypes[code.replace(/\d+$/, '')]
}
export function matchKit(style: (typeof hairCatalogue)[number], inventory: Item[], focus = '') {
  const stock = inventory
    .filter((p) => accessoryType(p) && !p.setAside && (!p.wearState || p.wearState === 'Available'))
    .map((p) => ({ p, type: accessoryType(p)!, left: p.quantity || 1 }))
  const matched: { p: Item; count: number; optional: boolean }[] = [],
    missing = []
  const accents = style.extra && kitOptions(style.extra)
  let tiesWithScrunchies = 0
  for (const code of [...style.needs, style.extra].filter(Boolean)) {
    const key = code.replace(/\d+$/, '')
    const types =
      key === 'tie' && accents && accents.includes(regular) ? [...accents, 'Elastic'] : kitTypes[key]
    const optional = code === style.extra
    let need = Number(code.slice(key.length)) || 1
    if (optional && types.includes(regular)) {
      need -= tiesWithScrunchies
      if (need <= 0) continue
    }
    const score = (x: (typeof stock)[number]) =>
      (x.p.aesthetics?.includes(focus) ? 10 : 0) +
      (x.p.aesthetics?.some((t) => style.tags.includes(t)) ? 3 : 0) +
      (x.left >= need ? 2 : 0) -
      types.indexOf(x.type)
    const eligible = stock
      .filter((x) => {
        const hold = x.p.attributes?.Hold
        if (!types.includes(x.type) || !x.left) return false
        if (!optional && hold === 'Decorative' && key !== 'oversized' && key !== 'jumbo') return false
        if (['claw', 'banana'].includes(key) && hold === 'Small section') return false
        return true
      })
      .sort((a, b) => {
        if (types.includes(regular) && a.type !== b.type) return types.indexOf(a.type) - types.indexOf(b.type)
        return score(b) - score(a)
      })
    for (const x of eligible) {
      const count = Math.min(need, x.left)
      if (key === 'tie' && x.type !== 'Elastic') tiesWithScrunchies += count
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
