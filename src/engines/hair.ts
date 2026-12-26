import { aestheticMatch } from '../domain/style.ts'
import { availableForStyling, hairAffinity } from './styling.ts'
import { hairCatalogue, regular, oversized, jumbo } from '../domain/hairstyles.ts'
import type { Item } from '../shared/inventory.ts'

type Hair = (typeof hairCatalogue)[number]
type Finish = NonNullable<Hair['finish']>
const pins = ['Pin', 'Bobby pin', 'U-pin', 'Spin pin']
const flat = ['Barrette', 'Snap clip', 'Alligator clip', 'Duckbill clip', 'Pin', 'Bobby pin', 'Claw clip']
const finishes = {
  clip: { types: flat, label: 'Bow, clip or decorative pin' },
  mini: { types: flat, label: 'Small bow, clip or decorative pin' },
  bun: { types: [...flat, 'U-pin', 'Spin pin', 'Comb'], label: 'Bow, clip, decorative pin or comb' },
  ribbon: { types: ['Ribbon'], label: 'Tied ribbon' },
  cuff: { types: ['Hair cuff'], label: 'Hair cuff' },
  regular: { types: [regular], label: 'Small scrunchie' },
  oversized: { types: [regular, oversized], label: 'Regular or oversized scrunchie' },
  jumbo: { types: [regular, oversized, jumbo], label: 'Regular, oversized or jumbo scrunchie' },
}
const tools: Record<string, string[]> = {
  bar: ['Barrette'],
  band: ['Headband', 'Elastic headband'],
  claw: ['Claw clip'],
  banana: ['Banana clip'],
  stick: ['Hair stick', 'Hair fork'],
}
const basics: Record<string, string> = {
  pin: 'Bobby pin or hairpin',
  tie: 'Elastic',
  miniTie: 'Small elastic',
  mini: 'Sectioning clip',
}
function toolName(key: string) {
  return key === 'claw' ? 'Large claw clip' : tools[key].join(' or ')
}
export function toolLabels(h: Hair) {
  return h.needs.map((code) => {
    const key = code.replace(/\d+$/, '')
    const count = code.slice(key.length)
    return (count ? count + ' × ' : '') + (basics[key] ?? toolName(key))
  })
}
export function finishOptions(finish: Finish) {
  return finish.options.map((key) => finishes[key])
}
export function accessoryType(p: Item) {
  if (p.kind !== 'Hair accessories') return
  if (p.format === regular) {
    if (/\bjumbo\b/i.test(p.size)) return jumbo
    if (/\boversized\b/i.test(p.size)) return oversized
  }
  return p.format
}
type Match = { p: Item; count: number; optional: boolean }
export function matchKit(
  style: Hair,
  inventory: Item[],
  focus: string[] = [],
  pairing: (item: Item) => number = () => 0,
) {
  const stock = inventory
    .flatMap((p) => {
      const type = accessoryType(p)
      if (!type || !availableForStyling(p)) return []
      const size = p.collection === 'fashion' ? p.size : ''
      const mini = /\b(mini|small|tiny)\b/i.test(size)
      const large = /\b(large|wide|jumbo|oversized|xl)\b/i.test(size)
      const hold = p.attributes?.Hold
      const decoration = p.attributes?.Decoration
      const decorated = !!decoration && decoration !== 'Plain'
      const fit = pairing(p)
      const preference = aestheticMatch(p, (t) => focus.includes(t))
      const score = fit + 5 * preference + hairAffinity(p, style) + (decorated ? 1 : 0)
      return [{ p, type, size, mini, large, hold, decorated, fit, preference, score }]
    })
    .sort((a, b) => b.score - a.score)
  const matched: Match[] = []
  const missing: string[] = []
  for (const code of style.needs) {
    if (basics[code.replace(/\d+$/, '')]) continue
    const tool = stock.find(
      ({ type, hold, mini }) =>
        tools[code].includes(type) &&
        hold !== 'Decorative' &&
        (!['claw', 'banana', 'bar'].includes(code) || (!mini && hold !== 'Small section')),
    )
    if (tool) matched.push({ p: tool.p, count: 1, optional: false })
    else missing.push(code === 'band' ? 'Headband' : toolName(code))
  }
  const finish = style.finish
  const alternatives: Match[] = []
  if (finish) {
    const { count } = finish
    for (const { p, type, size, mini, large, hold, decorated, fit, preference } of stock) {
      if (fit < 0 || (p.quantity ?? 1) < count || matched.some((m) => m.p.uid === p.uid)) continue
      if (pins.includes(type) && !decorated) continue
      if (type === 'Claw clip' && !mini && hold !== 'Small section') continue
      if (type === 'Ribbon' && /\b(long|trailing|extra long)\b/i.test(size + ' ' + p.name)) continue
      const option = finish.options.find((key) => finishes[key].types.includes(type))
      if (!option) continue
      if (option === 'mini' && type === 'Barrette' && !mini && hold !== 'Small section' && !decorated)
        continue
      if ((option === 'mini' || count > 1) && option !== 'oversized' && (large || hold === 'Full updo'))
        continue
      if (option === 'regular' && large) continue
      if (flat.includes(type) && option !== 'bun' && hold === 'Full updo') continue
      if (
        p.aesthetics?.length &&
        !preference &&
        !aestheticMatch(p, (t) => style.tags.includes(t)) &&
        fit <= 0
      )
        continue
      alternatives.push({ p, count, optional: true })
    }
    if (alternatives.length) matched.push(alternatives[0])
  }
  return {
    name: style.name,
    matched,
    missing,
    alternatives,
    tip: alternatives.length ? undefined : style.plainTip,
  }
}
