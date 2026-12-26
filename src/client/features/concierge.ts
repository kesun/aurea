import { beautyAffinity, themeFor } from '../../engines/beauty'
import { hairCatalogue } from '../../domain/hairstyles'
import { aestheticMatch, aestheticWeight, suitableOccasions } from '../../domain/style'
import {
  assessPair,
  palettePair,
  colourTraits,
  hairAffinity,
  itemTraits,
  pieceName,
} from '../../engines/styling'
import { accessoryType, matchKit } from '../../engines/hair'
import { aesthetics, createCombo, selectMakeupShades, type MakeupSource } from '../../engines/makeup'
import { pairScent, availableFragrance, scentScore, scentStyles } from '../../engines/fragrance'
import { defaultBrief, suggestOutfit, slot, conflicts, preference, type Brief } from '../../engines/outfit'
import type { Inventory } from '../../shared/inventory'
import type { Canvas } from '../stores/atelier'
import type { AtelierEditor } from '../stores/navigation'
import { wardrobeChoices, resolveOutfit } from '../stores/outfit'
import { pairedLashes } from './look'

export const directions = ['Warm', 'Cool', 'Neutral', 'Muted', 'Vibrant']
export type StylingBrief = Brief & { colour: string; minutes: number }
export const initialBrief: StylingBrief = { ...defaultBrief, colour: '', minutes: 0 }
export type Scope = AtelierEditor | 'all'
function matches(direction: string, traits: ReturnType<typeof colourTraits>) {
  return !!direction && (traits.Temperature === direction || traits.Intensity === direction)
}
function makeupMinutes(picks: Canvas['makeup']) {
  return picks.reduce((n, p) => n + 1 + Number(!!p.clearBrow) + Number(!!p.clearFinish), 0)
}
function signature(look: Canvas) {
  return JSON.stringify([
    look.outfit.map((p) => p.uid).sort(),
    look.makeup.map((x) => [x.key, x.role, x.clearFinish?.key, x.clearBrow?.key]),
    look.hair,
    look.fragrance,
  ])
}

export function suggestCanvas(
  inventory: Pick<Inventory, 'items' | 'hairPrefs'>,
  rows: MakeupSource[],
  base: Canvas,
  brief: StylingBrief,
  scope: Scope,
  random = Math.random,
  target?: string,
) {
  const { items, hairPrefs } = inventory
  const look = { ...base }
  const can = (section: AtelierEditor) =>
    (scope === 'all' || scope === section) && !base.locks.includes(section)
  const reasons: string[] = []
  const notes: string[] = []
  const stock = wardrobeChoices(items)
  const wardrobePalette = (piece: (typeof stock)[number]) =>
    piece.colours && piece.colours.length > 1
      ? piece.colours.map((hex) => ({ ...colourTraits(hex), ...piece.attributes }))
      : [itemTraits(piece)]
  const existing = resolveOutfit(stock, base.outfit)
  const keepHair = hairCatalogue.find((h) => h.id === base.hair && !can('hair'))
  const keepMakeup = !can('makeup') ? base.makeup : target ? base.makeup.filter((x) => x.key !== target) : []
  const fixedScent = items
    .filter(availableFragrance)
    .find((p) => !can('fragrance') && p.uid === base.fragrance)
  const direction =
    brief.colour ||
    keepMakeup.map((x) => colourTraits(x.c ?? undefined).Temperature).find((t) => t && t !== 'Neutral') ||
    ''
  const weatherSensitive = ['Rainy', 'Snowy', 'Hot'].includes(brief.weather)
  const keptColours = keepMakeup.flatMap((x) => (x.c ? [x.c] : []))
  const outfitFit = (p: (typeof stock)[number]) => {
    let score = direction && wardrobePalette(p).some((t) => matches(direction, t)) ? 6 : 0
    score += palettePair(p.colours ?? [], keptColours, brief.adventure).score
    if (keepHair) score += hairAffinity(p, keepHair)
    if (keepMakeup[0]?.style) score += 4 * aestheticMatch(p, (t) => themeFor(t) === keepMakeup[0].style)
    return score
  }
  if (can('outfit') && target) {
    const piece = existing.find((d) => d.uid === target && !d.locked)?.p
    if (piece) {
      const rest = existing.filter((d) => d.uid !== target).map((d) => d.p)
      const score = (p: typeof piece) =>
        outfitFit(p) +
        preference(p, brief) +
        rest.reduce(
          (n, q) =>
            n +
            assessPair(p, q, brief.adventure).score +
            (brief.preferSets && p.setId && p.setId === q.setId ? 8 : 0),
          0,
        )
      const pool = stock.filter(
        (p) =>
          p.uid !== target &&
          slot(p) === slot(piece) &&
          !rest.some((q) => q.uid === p.uid || (piece.kind !== 'Hair accessories' && conflicts(p, q))),
      )
      let replacement
      if (piece.kind === 'Hair accessories' && keepHair) {
        if (base.locks.includes('hair')) return { look, reasons, notes, changed: false }
        const essential = matchKit(keepHair, [piece]).matched.some((m) => !m.optional)
        const kit = matchKit(keepHair, pool, brief.aesthetics, (p) =>
          p.collection === 'fashion' ? score(p) : 0,
        )
        replacement = kit.matched.find((m) => m.optional !== essential)?.p
      } else
        replacement = pool
          .map((p) => ({ p, score: score(p) + random() * 2 }))
          .sort((a, b) => b.score - a.score)[0]?.p
      if (replacement)
        look.outfit = base.outfit.map((d) => (d.uid === target ? { ...d, uid: replacement.uid } : d))
    }
  } else if (can('outfit')) {
    const fixed = existing
      .filter((d) => d.locked || (!can('hair') && d.p.kind === 'Hair accessories'))
      .map((d) => d.p)
    const result = suggestOutfit(
      stock.filter((p) => p.kind !== 'Hair accessories'),
      fixed,
      brief,
      base.outfit.map((x) => x.uid),
      random,
      outfitFit,
    )
    if (result.pieces) {
      look.outfit = result.pieces.map((p) => ({
        uid: p.uid,
        locked: base.outfit.some((x) => x.uid === p.uid && x.locked),
      }))
      if (result.message) reasons.push(...result.message.split('\n'))
    } else if (scope === 'outfit') notes.push(result.message)
  }
  const restyleHair = can('hair') && !base.locks.includes('outfit')
  if (restyleHair) {
    const previousAccessories = new Set(
      existing.filter(({ p }) => p.kind === 'Hair accessories').map((d) => d.uid),
    )
    look.outfit = look.outfit.filter((d) => d.locked || !previousAccessories.has(d.uid))
  }
  const retained = resolveOutfit(stock, look.outfit).map((d) => d.p)
  const pieces = retained.filter((p) => p.kind !== 'Hair accessories')
  const tagWeights = new Map<string, number>()
  for (const tag of [...brief.aesthetics, ...(keepHair?.tags ?? [])]) tagWeights.set(tag, 1)
  for (const piece of retained) {
    for (const tag of piece.aesthetics ?? []) {
      tagWeights.set(tag, Math.max(tagWeights.get(tag) ?? 0, aestheticWeight(piece, tag)))
    }
  }
  const tags = [...tagWeights.keys()].sort((a, b) => tagWeights.get(b)! - tagWeights.get(a)!)
  const palette = retained.flatMap(wardrobePalette)
  const tone =
    direction || palette.find((t) => t.Temperature && t.Temperature !== 'Neutral')?.Temperature || ''
  if (palette.some((t) => matches(direction, t)))
    reasons.push('The outfit picks up the ' + direction.toLowerCase() + ' palette.')
  const short = brief.minutes > 0 && brief.minutes <= 10
  const mood = chooseMood()
  function chooseMood() {
    const dressy = ['Dinner', 'Wedding', 'Gala'].includes(brief.occasion)
    return aesthetics
      .map((a, index) => {
        let score = random() * (brief.adventure === 'Experimental' ? 4 : 1)
        const match = tags.find((t) => themeFor(t) === a.name)
        if (match) score += 4 * tagWeights.get(match)!
        if (brief.aesthetics.some((t) => themeFor(t) === a.name)) score += 6
        if (fixedScent)
          score += scentScore(fixedScent, scentStyles[a.name]) + beautyAffinity(fixedScent, a.name)
        if (
          a.name === 'Natural' &&
          (short || ['Work', 'Travel', 'Everyday'].includes(brief.occasion) || brief.adventure === 'Safe')
        )
          score += 4
        if (a.name === 'Soft glam' && dressy) score += 4
        if (
          a.name === 'Bold' &&
          (brief.occasion === 'Party' || palette.some((t) => t.Intensity === 'Vibrant'))
        )
          score += 3
        return { a, index, score }
      })
      .sort((a, b) => b.score - a.score)[0]
  }
  if (can('makeup') && rows.length && (!target || base.makeup.some((x) => x.key === target))) {
    const reserve = keepHair?.time ?? (can('hair') ? 1 : 0)
    const budget = brief.minutes ? Math.max(1, brief.minutes - reserve) : Infinity
    const wear = new Set(
      rows
        .filter((row) =>
          /waterproof|water-resistant|long[- ]wear|smudge-proof/i.test(
            [row.format, row.finish, row.surface].join(' '),
          ),
        )
        .map((row) => row.key),
    )
    const colours = [...keptColours, ...retained.flatMap((p) => p.colours ?? [])]
    const step = target ? base.makeup.find((x) => x.key === target) : undefined
    const sources = step
      ? rows.flatMap((row) => {
          if (row.kind !== step.kind) return [row]
          const shades = row.shades.filter((x) => x.key !== step.key)
          return shades.length ? [{ ...row, shades }] : []
        })
      : rows
    const picks = (step ? selectMakeupShades : createCombo)(
      sources,
      step?.style
        ? Math.max(
            0,
            aesthetics.findIndex((a) => a.name === step.style),
          )
        : mood.index,
      base.makeup,
      random,
      short,
      (x) => {
        const traits = colourTraits(x.c ?? undefined)
        let bonus = matches(tone, traits) ? 1.8 : 0
        if (x.c) bonus += palettePair([x.c], colours, brief.adventure).score * 0.4
        if (traits.Intensity && palette.some((t) => t.Intensity === traits.Intensity)) bonus += 0.5
        if (weatherSensitive && wear.has(x.productKey ?? x.key)) bonus += 2
        return bonus
      },
      brief.occasion,
    )
    if (step) {
      const alternative =
        picks.find(
          (x) => x.kind === step.kind && x.role === step.role && !base.makeup.some((y) => y.key === x.key),
        ) ??
        picks.find((x) => x.kind === step.kind && !step.role && !base.makeup.some((y) => y.key === x.key))
      if (alternative)
        look.makeup = base.makeup.map((x) =>
          x === step ? { ...alternative, clearBrow: x.clearBrow, clearFinish: x.clearFinish } : x,
        )
    } else {
      const limited = picks.slice(0, budget)
      // A lash base has no purpose without the mascara or lashes that follow it.
      if (limited.at(-1)?.role === 'lashBase') limited.pop()
      const next = pairedLashes(limited)
      if (next.length) {
        look.makeup = next
        const coordinated = next.some((x) => matches(tone, colourTraits(x.c ?? undefined)))
        reasons.push(
          mood.a.name +
            ' · ' +
            mood.a.mood +
            (coordinated ? ' with ' + tone.toLowerCase() + ' tones' : '') +
            '.',
        )
      }
    }
  }
  const makeupTime = makeupMinutes(look.makeup)
  const activeStyle = look.makeup[0]?.style
  const style = activeStyle && Object.hasOwn(scentStyles, activeStyle) ? activeStyle : mood.a.name
  function chooseHair() {
    const choices = hairCatalogue
      .flatMap((h) => {
        const flags = hairPrefs?.[h.id] ?? []
        if (flags.some((f) => ['Unsuitable', 'Uncomfortable', 'Too difficult'].includes(f))) return []
        let score = pieces.reduce((sum, p) => sum + hairAffinity(p, h), 0)
        score += 4 * Math.max(0, ...h.tags.map((t) => tagWeights.get(t) ?? 0))
        if (h.tags.some((t) => themeFor(t) === style)) score += 2
        if (suitableOccasions(h.formality).includes(brief.occasion)) score += 4
        if (weatherSensitive && ['Up', 'Braid', 'Ponytail'].includes(h.shape)) score += 4
        if (flags.includes('Favourite')) score += 3
        if (brief.adventure === 'Safe' && flags.includes('Learned')) score += 3
        if (brief.adventure === 'Experimental' && flags.includes('Want to try')) score += 3
        score += random() * (brief.adventure === 'Experimental' ? 6 : 2)
        const over = brief.minutes ? Math.max(0, h.time + makeupTime - brief.minutes) : 0
        return [{ h, score, over }]
      })
      .sort((a, b) => a.over - b.over || b.score - a.score)

    // Check the fastening only after ranking the hairstyle. Accents never gate a style.
    const kitStock = stock.filter(
      (p) => accessoryType(p) && (restyleHair || look.outfit.some((d) => d.uid === p.uid)),
    )
    const pairing = (accessory: (typeof items)[number]) => {
      if (look.outfit.some((d) => d.uid === accessory.uid)) return 20
      const fit = pieces.reduce((sum, p) => sum + assessPair(p, accessory, brief.adventure).score, 0)
      return fit / Math.max(1, pieces.length)
    }
    let repeat
    for (const { h, over } of choices) {
      if (scope !== 'hair' && repeat && over > repeat.over) break
      const kit = matchKit(h, kitStock, brief.aesthetics, pairing)
      if (
        kit.missing.length ||
        retained.some((p) => p.kind === 'Hair accessories' && !kit.matched.some((m) => m.p.uid === p.uid))
      )
        continue
      if (h.id !== base.hair) return { h, kit }
      repeat ??= { h, kit, over }
    }
    return repeat
  }

  if (can('hair')) {
    const best = chooseHair()
    if (best) {
      const { h, kit } = best
      look.hair = h.id
      if (restyleHair) {
        for (const { p } of kit.matched)
          if (!look.outfit.some((d) => d.uid === p.uid))
            look.outfit = [...look.outfit, { uid: p.uid, locked: false }]
      }
      const link =
        pieces.some((p) => p.attributes?.Neckline === 'High') && h.neck === 'Open'
          ? 'keeps the high neckline clear'
          : pieces.some((p) => p.format === 'Earrings') && h.ears === 'Visible'
            ? 'shows off the earrings'
            : weatherSensitive && ['Up', 'Braid', 'Ponytail'].includes(h.shape)
              ? 'keeps hair gathered for ' + brief.weather.toLowerCase() + ' weather'
              : tags.find((t) => h.tags.includes(t)) || h.level
      reasons.push(kit.name + ' · ' + link + ' · ' + h.time + ' min.')
      if (kit.matched.length)
        reasons.push(
          'Hair kit · ' +
            kit.matched.map(({ p, count }) => (count > 1 ? count + ' × ' : '') + pieceName(p)).join(', '),
        )
    } else {
      if (restyleHair)
        look.outfit = [
          ...look.outfit,
          ...existing
            .filter((d) => d.p.kind === 'Hair accessories' && !d.locked)
            .map(({ uid, locked }) => ({ uid, locked })),
        ]
      notes.push('No available hairstyle fits your preferences and tools.')
    }
  }
  if (can('fragrance')) {
    const pool = scope === 'fragrance' ? items.filter((p) => p.uid !== base.fragrance) : items
    const scent = pairScent(pool, style, base.fragrance, random, brief.occasion)
    if (scent) {
      look.fragrance = scent.key
      reasons.push(
        scent.score > 0
          ? style + ' fragrance pairing · ' + scent.idea + '.'
          : scent.name + ' is available, with no close scent match for ' + style + '.',
      )
    }
  }
  const minutes = makeupTime + (hairCatalogue.find((h) => h.id === look.hair)?.time ?? 0)
  if (minutes)
    reasons.push(
      'Hair and makeup · about ' +
        minutes +
        ' min' +
        (brief.minutes && minutes > brief.minutes ? ' (over your target)' : '') +
        '.',
    )
  const key = signature(look)
  const changed = key !== signature(base)
  return { look, reasons, notes, changed }
}
