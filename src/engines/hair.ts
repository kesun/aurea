import { aestheticMatch } from '../domain/style.ts'
import { previousAccessories } from '../domain/hairAccessories.ts'
import { availableForStyling, hairAffinity } from './styling.ts'
import { hairCatalogue, regular, oversized, jumbo } from '../domain/hairstyles.ts'
import type { Item } from '../shared/inventory.ts'
const clips = ['Barrette', 'Snap clip', 'Alligator clip', 'Duckbill clip', 'Clip']
// Flat accents can sit against loose hair. A bun or braided base also
// gives forked pins and combs enough hair to grip.
const flat = [...clips, 'Pin', 'Bobby pin', 'Claw clip']
const pins = ['Pin', 'Bobby pin', 'U-pin', 'Spin pin']
const kitTypes: Record<string, string[]> = {
  side: flat,
  overTie: flat,
  wrap: ['Ribbon', ...flat],
  bun: ['Pin', 'U-pin', 'Spin pin', 'Comb', ...clips, 'Bobby pin', 'Claw clip'],
  mini: flat,
  bar: ['Barrette'],
  band: ['Headband', 'Elastic headband'],
  pin: pins,
  tie: ['Elastic', regular, 'Spiral hair tie', 'Hair bungee'],
  miniTie: ['Elastic'],
  oversized: [oversized, regular],
  jumbo: [jumbo, oversized, regular],
  claw: ['Claw clip'],
  cuff: ['Hair cuff'],
  smallClaw: ['Claw clip', 'Clip'],
  banana: ['Banana clip'],
  stick: ['Hair stick', 'Hair fork'],
}
function previous(p: Item) {
  if (p.kind === 'Hair accessories' && p.format && Object.hasOwn(previousAccessories, p.format))
    return previousAccessories[p.format]
}
export function accessoryType(p: Item) {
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
    const size = old?.size ?? (p.collection === 'fashion' ? p.size : '')
    const mini = /\b(mini|small|tiny)\b/i.test(size)
    const longRibbon = type === 'Ribbon' && /\b(long|trailing|extra long)\b/i.test(size + ' ' + p.name)
    if (longRibbon) return []
    const large = /\b(large|wide|jumbo|oversized|xl)\b/i.test(size)
    return [{ p, type, decoration, mini, large }]
  })
  let illustrated = false
  const matched: { p: Item; count: number; optional: boolean }[] = []
  const missing: string[] = []
  for (const code of [...style.needs, style.extra].filter(Boolean)) {
    const key = code.replace(/\d+$/, '')
    const optional = code === style.extra
    if (!optional && basics.has(key)) continue
    const types = kitOptions(code)
    const count = Number(code.slice(key.length)) || 1
    const accent = ['side', 'overTie', 'wrap', 'bun', 'mini'].includes(key)
    const small = key === 'mini' || key === 'smallClaw' || (accent && count > 1)
    const ornament = optional ? style.ornament : undefined
    let best: Item | undefined
    let bestScore = -Infinity
    for (const { p, type, decoration, mini, large } of stock) {
      // A repeated accent must be a complete group of the same inventory item.
      if (!types.includes(type) || (p.quantity ?? 1) < count || matched.some((m) => m.p.uid === p.uid))
        continue
      const hold = p.attributes?.Hold
      if (!optional && hold === 'Decorative') continue
      if (small && (large || hold === 'Full updo')) continue
      if (['claw', 'banana', 'bar'].includes(key) && (hold === 'Small section' || mini)) continue
      if (accent) {
        if (type === 'Claw clip' && !mini && hold !== 'Small section') continue
        if (key !== 'bun' && hold === 'Full updo') continue
      }
      const fit = pairing(p)
      if (optional && fit < 0) continue
      const exact = ornament
        ? ornament === decoration || (ornament === 'Bow' && (type === 'Ribbon' || decoration === 'Ribbon'))
        : !pins.includes(type)
      const decorated = decoration && decoration !== 'Plain'
      const focusMatch = aestheticMatch(p, (t) => focus.includes(t))
      const styleMatch = aestheticMatch(p, (t) => style.tags.includes(t))
      if (accent) {
        // Leave basic fasteners to the tool kit unless they add something to the look.
        if (
          !decorated &&
          type !== 'Ribbon' &&
          !focusMatch &&
          !styleMatch &&
          !p.colours?.length &&
          fit <= 0 &&
          (ornament || pins.includes(type))
        )
          continue
        if (p.aesthetics?.length && !focusMatch && !styleMatch && !exact && fit <= 0) continue
      }
      const preference = accent ? (decorated ? 1 : 0) : -types.indexOf(type)
      const score =
        fit +
        5 * focusMatch +
        hairAffinity(p, style) +
        preference +
        (small && mini ? 2 : 0) +
        (ornament && exact ? 3 : 0)
      if (score > bestScore) {
        bestScore = score
        best = p
        if (optional) illustrated = exact
      }
    }
    if (best) matched.push({ p: best, count, optional })
    else if (!optional) missing.push(key === 'claw' ? 'Large claw clip' : types[0])
  }
  const accent = matched.find((m) => m.optional)
  const name = illustrated ? style.name : (style.plainName ?? style.name)
  return { name, matched, missing, tip: accent ? undefined : style.plainTip }
}
