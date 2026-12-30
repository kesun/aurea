import { aestheticMatch, aestheticWeight } from '../domain/style.ts'
import { attributes, flexibleTops } from '../domain/styleGuide.ts'
import type { Item } from '../shared/inventory.ts'
import { assessPair, availableForStyling, occasionsFor, pieceName, type Adventure } from './styling.ts'

export const weatherOptions = ['Hot', 'Mild', 'Cool', 'Cold', 'Rainy', 'Snowy'] as const
export type Brief = {
  aesthetics: string[]
  occasion: string
  weather: (typeof weatherOptions)[number] | ''
  adventure: Adventure
  preferSets: boolean
}
export const defaultBrief: Brief = {
  aesthetics: [],
  occasion: '',
  weather: '',
  adventure: 'Balanced',
  preferSets: false,
}
type Piece = Extract<Item, { collection: 'fashion' }>
const dress = 'Dresses & one-pieces'
const basics = ['Tops', 'Bottoms', dress]
function role(p: Piece) {
  if (p.format === 'Bodysuit') return 'Base layer'
  return p.attributes?.['Layer role'] || (flexibleTops.includes(p.format ?? '') ? 'Either' : 'Base layer')
}
export function slot(p: Piece) {
  if (p.kind === 'Tops' && role(p) === 'Mid layer') return 'Mid layer'
  if (p.kind === 'Clothing' && p.format === 'Suit') return dress
  if (p.kind === 'Jewellery') return p.format === 'Pendant' ? 'Necklace' : p.format || p.kind
  return p.kind
}
// Wearing a sweatshirt on its own does not make it a thin base for another pullover.
function substantial(p: Piece) {
  const weight = p.attributes?.['Fabric weight']
  if (weight === 'Heavy') return true
  if (p.kind !== 'Tops' || !flexibleTops.includes(p.format ?? '')) return false
  if (p.format === 'Hoodie' || p.format === 'Sweatshirt') return true
  return weight !== 'Light' && !(p.format === 'Zip-up top' && !weight && p.attributes?.Fit === 'Fitted')
}
function fitsOver(over: Piece, under: Piece) {
  if (role(over) === 'Base layer' || role(under) === 'Mid layer') return false
  if (over.format === under.format || substantial(under)) return false
  const fit = under.attributes?.Fit
  const room = over.attributes?.Fit
  if (fit === 'Oversized' || (fit === 'Relaxed' && room !== 'Relaxed' && room !== 'Oversized')) return false
  if (room === 'Fitted' && fit === 'Regular') return false
  return !(over.attributes?.['Fabric weight'] === 'Light' && under.attributes?.['Fabric weight'] === 'Medium')
}
function fitsInsideCoat(inner: Piece, coat: Piece) {
  if (inner.kind !== 'Tops' && slot(inner) !== dress) return true
  if (coat.format === 'Cardigan' && inner.format === 'Cardigan') return false
  const lightByDefault = coat.format === 'Blazer' || coat.format === 'Cardigan'
  if (lightByDefault && inner.format === 'Suit') return false
  const room = coat.attributes?.Layering || (lightByDefault ? 'Room for a light top' : undefined)
  if (room !== 'Close fit' && room !== 'Room for a light top') return true
  if (inner.format === 'Suit' || substantial(inner) || inner.attributes?.Fit === 'Oversized') return false
  return room !== 'Close fit' || inner.attributes?.Fit !== 'Relaxed'
}
function tallBoots(p: Piece) {
  return (
    p.kind === 'Shoes' &&
    p.format === 'Boots' &&
    ['Knee', 'Over knee'].includes(p.attributes?.['Shaft height'] ?? '')
  )
}
function blocksTallBoots(p: Piece) {
  if (p.kind === dress) return p.format === 'Jumpsuit'
  if (p.kind !== 'Bottoms') return false
  if (p.format === 'Leggings') return p.attributes?.Silhouette !== 'Bodycon'
  return ['Culottes', 'Jeans', 'Sweatpants', 'Trousers'].includes(p.format ?? '')
}
export function conflicts(a: Piece, b: Piece) {
  const first = slot(a),
    second = slot(b)
  if (a.kind === 'Tops' && b.kind === 'Tops') {
    return a.uid === b.uid || !(fitsOver(a, b) || fitsOver(b, a))
  }
  if (first === second) return true
  if (tallBoots(a)) return blocksTallBoots(b)
  if (tallBoots(b)) return blocksTallBoots(a)
  if ([first, second].includes(dress) && basics.includes(first) && basics.includes(second)) return true
  if (first === 'Outerwear') return !fitsInsideCoat(b, a)
  if (second === 'Outerwear') return !fitsInsideCoat(a, b)
  return false
}
export function pairingHints(p: Piece, others: Piece[], adventure: Adventure) {
  if (
    (p.kind === 'Tops' && others.filter((q) => q.kind === 'Tops').length >= 2) ||
    others.some((q) => conflicts(p, q))
  )
    return []
  const hints = new Map<string, string>()
  for (const q of others) {
    for (const reason of assessPair(q, p, adventure).reasons) {
      if (!hints.has(reason)) hints.set(reason, pieceName(q))
    }
  }
  return [...hints].map(([reason, name]) => reason + ' · ' + name)
}
const warmth = Object.keys(attributes.Warmth.options)
export function preference(p: Piece, brief: Brief) {
  let score = 0
  const a = p.attributes ?? {}
  const occasions = occasionsFor(p)
  if (brief.occasion && occasions.length) score += occasions.includes(brief.occasion) ? 9 : -6
  if (brief.aesthetics.length && p.aesthetics?.length) {
    const match = aestheticMatch(p, (t) => brief.aesthetics.includes(t))
    score += match ? 9 * match : -2 * aestheticMatch(p, () => true)
  }
  const selected = brief.weather
  const snowy = selected === 'Snowy'
  const weather = snowy ? 'Cold' : selected
  if (weather === 'Rainy' || snowy) {
    if (a['Weather protection']) score += a['Weather protection'] === 'Dry only' ? -12 : 9
    if (a.Toe === 'Open') score -= 4
  }
  if (snowy) {
    if (a['Weather protection'] === 'Waterproof') score += 3
    if (p.kind === 'Shoes') {
      if (p.format === 'Boots') score += 5
      if (['Sandals', 'Slippers'].includes(p.format ?? '')) score -= 8
      if (['High', 'Very high'].includes(a['Heel height'])) score -= 8
      if (['Flat', 'Low'].includes(a['Heel height'])) score += 2
    }
    if (p.kind === 'Outerwear' && ['Coat', 'Parka'].includes(p.format ?? '')) score += 3
  }
  if (weather && weather !== 'Rainy') {
    const target = { Hot: 0, Mild: 1, Cool: 3, Cold: 4 }[weather]
    const level = warmth.indexOf(a.Warmth)
    if (level !== -1) score += 4 - 3 * Math.abs(target - level)
    if (p.seasons.length && p.seasons.length < 4) {
      const fit = weather === 'Hot' ? ['Summer'] : weather === 'Cold' ? ['Winter'] : ['Spring', 'Autumn']
      score += p.seasons.some((s) => fit.includes(s)) ? 3 : -2
    }
    if (a['Fabric weight'] === 'Heavy') score += weather === 'Hot' ? -5 : weather === 'Cold' ? 2 : 0
  }
  if (brief.occasion === 'Travel') {
    if (['High', 'Very high'].includes(a['Heel height'])) score -= 5
    if (['Back', 'Crossbody'].includes(a.Carry)) score += 3
    if (a.Capacity === 'Mini') score -= 3
    if (a.Stretch === 'High') score += 2
  }
  if (weather === 'Hot') {
    if (a.Sleeves === 'Sleeveless' || a.Toe === 'Open' || a.Brim === 'Wide') score += 2
    if (tallBoots(p) || p.format === 'Winter scarf') score -= 6
  }
  if (weather === 'Cold') {
    if (a.Sleeves === 'Long' || a.Coverage === 'Opaque' || p.format === 'Winter scarf') score += 2
    if (a.Toe === 'Open' || a.Sleeves === 'Sleeveless' || a.Coverage === 'Sheer') score -= 4
  }
  if (a.Comfort === 'High') score += brief.occasion === 'Travel' ? 6 : 1
  if (a.Comfort === 'Low') score -= brief.occasion === 'Travel' ? 6 : 1
  return score
}

// Roll once per category, so owning more examples never makes an extra compulsory.
const extras: Record<string, { base: number; accents: string[] }> = {
  Bags: { base: 0.57, accents: ['Parisian', 'Elegant', 'Y2K', 'Streetwear'] },
  Outerwear: { base: 0.18, accents: ['Academia', 'Edgy', 'Preppy', 'Streetwear'] },
  Jewellery: {
    base: 0.46,
    accents: ['Elegant', 'Princess', 'Bohemian', 'Soft glam', 'Goth', 'Bold', 'Romantic'],
  },
  'Hair accessories': {
    base: 0.16,
    accents: ['Coquette', 'Balletcore', 'Fairytale', 'Princess', 'Y2K', 'Cottagecore'],
  },
  Headwear: { base: 0.09, accents: ['Streetwear', 'Vintage', 'Bohemian'] },
  Scarves: { base: 0.09, accents: ['Parisian', 'Vintage', 'Academia', 'Bohemian'] },
  Belts: { base: 0.17, accents: ['Edgy', 'Preppy', 'Vintage', 'Goth', 'Y2K'] },
  Hosiery: { base: 0.16, accents: ['Balletcore', 'Preppy', 'Academia', 'Goth', 'Coquette'] },
  Eyewear: { base: 0.12, accents: ['Streetwear', 'Y2K', 'Bold', 'Parisian'] },
  Accessories: { base: 0.07, accents: ['Bold', 'Edgy', 'Fairytale', 'Goth', 'Vintage'] },
}

function inclusion(kind: string, brief: Brief, core: Piece[]) {
  const { base, accents } = extras[kind]
  const strength = (tags: string[]) =>
    brief.aesthetics.length
      ? Number(brief.aesthetics.some((t) => tags.includes(t)))
      : Math.max(0, ...core.map((p) => aestheticMatch(p, (t) => tags.includes(t))))
  const { weather, occasion } = brief
  const winter = weather === 'Cold' || weather === 'Snowy'
  const dressy = ['Gala', 'Dinner', 'Wedding', 'Party'].includes(occasion)
  let chance = base + 0.26 * strength(accents)
  if (kind === 'Outerwear') {
    if (weather === 'Hot') return 0
    if (winter || weather === 'Rainy') return 1
    if (weather === 'Cool') chance += 0.54
  }
  if (kind === 'Bags' && ['Work', 'Travel'].includes(occasion)) chance += 0.28
  if (kind === 'Jewellery' && dressy) chance += 0.23
  if (kind === 'Headwear' || kind === 'Scarves') {
    if (winter) chance += weather === 'Snowy' ? 0.44 : 0.29
    if (weather === 'Cool') chance += 0.12
    if (dressy) chance -= 0.12
  }
  if (kind === 'Hosiery' && winter) chance += 0.22
  if (kind === 'Eyewear' && weather === 'Hot') chance += 0.25
  if (!['Bags', 'Outerwear'].includes(kind)) {
    chance *= 1 - 0.5 * strength(['Minimalist', 'Natural'])
    if (brief.adventure === 'Experimental') chance += 0.08
  }
  return Math.min(0.95, Math.max(0, chance))
}

export function suggestOutfit(
  stock: Piece[],
  locked: Piece[],
  brief: Brief,
  previous: string[],
  random = Math.random,
  affinity?: (piece: Piece) => number,
) {
  const unavailable = locked.find((p) => !availableForStyling(p))
  if (unavailable) return { message: 'Unlock ' + pieceName(unavailable) + ' first. It is unavailable.' }
  for (const [i, p] of locked.entries()) {
    const clash = locked.slice(i + 1).find((q) => conflicts(q, p))
    if (clash)
      return { message: 'Unlock either ' + pieceName(p) + ' or ' + pieceName(clash) + ' to suggest a look.' }
  }
  const lockedTops = locked.filter((p) => p.kind === 'Tops')
  if (lockedTops.length > 2) return { message: 'Unlock a top to leave one base and one mid layer.' }
  const pool = stock.filter(
    (p) =>
      availableForStyling(p) &&
      !(
        p.kind === 'Bags' &&
        p.attributes?.['Weather protection'] === 'Dry only' &&
        (brief.weather === 'Rainy' || brief.weather === 'Snowy')
      ) &&
      !locked.some((q) => p.uid === q.uid || conflicts(p, q)) &&
      (p.kind !== 'Clothing' || p.format === 'Suit'),
  )
  const groups = new Map<string, Piece[]>()
  for (const p of pool) {
    const key = slot(p)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(p)
  }

  // An Either top can fill the base slot or complete a pair, never both.
  const tops = pool.filter((p) => p.kind === 'Tops')
  const layers = tops.filter((p) => role(p) !== 'Base layer')
  if (lockedTops.some((p) => role(p) !== 'Mid layer')) groups.delete('Tops')
  const paths: string[][] = []
  if (groups.has(dress)) paths.push([dress])
  const separates = ['Tops', 'Bottoms'].filter((k) => groups.has(k))
  if (separates.length === 2 || !paths.length) paths.push(separates)
  const optional = pool.filter(
    (p) =>
      Object.hasOwn(extras, p.kind) &&
      !(
        brief.weather === 'Hot' &&
        (p.kind === 'Outerwear' || p.format === 'Winter scarf' || p.format === 'Beanie')
      ),
  )
  const draws = new Map(Array.from(new Set(optional.map((p) => p.kind)), (kind) => [kind, random()]))
  const adventure = brief.adventure
  const noise = { Safe: 1, Balanced: 3, Experimental: 5 }[adventure]
  const setBonus = 8
  const setSlots = new Map<string, Set<string>>()
  if (brief.preferSets) {
    for (const piece of pool) {
      if (!piece.setId) continue
      const slots = setSlots.get(piece.setId) ?? new Set<string>()
      slots.add(slot(piece))
      setSlots.set(piece.setId, slots)
    }
  }
  const weights = new Map(
    pool.map((p) => [
      p,
      preference(p, brief) + (affinity?.(p) ?? 0) + random() * noise - (previous.includes(p.uid) ? 2 : 0),
    ]),
  )
  // Keep several promising combinations through each slot instead of committing to the first match.
  type Look = { pieces: Piece[]; score: number; matches: number }
  function extend(looks: Look[], options: Piece[], optional = false) {
    const next: Look[] = []
    for (const look of looks) {
      let added = false
      for (const p of options) {
        if (optional && look.pieces.some((q) => q.kind === p.kind && !locked.includes(q))) continue
        if (look.pieces.some((q) => conflicts(p, q))) continue
        const affinity =
          look.pieces.reduce((n, q) => n + assessPair(q, p, adventure).score, 0) /
          Math.max(1, look.pieces.length)
        const blend =
          4 *
          Math.max(
            0,
            ...brief.aesthetics.map(
              (tag) =>
                aestheticWeight(p, tag) - Math.max(0, ...look.pieces.map((q) => aestheticWeight(q, tag))),
            ),
          )
        const completesSet = brief.preferSets && p.setId && look.pieces.some((q) => q.setId === p.setId)
        const score = weights.get(p)! + affinity + blend + (completesSet ? setBonus : 0)
        if (optional && score < 0 && look.pieces.length) continue
        next.push({
          pieces: [...look.pieces, p],
          score: look.score + score,
          matches: look.matches + (completesSet ? 1 : 0),
        })
        added = true
      }
      if (!added) next.push(look)
    }
    const ranked = next.sort((a, b) => b.score - a.score)
    // Reserve a few paths for sets whose partner comes in a later slot.
    const best = ranked.slice(0, 6)
    if (setSlots.size) {
      for (const candidate of ranked.slice(6)) {
        const id = candidate.pieces.at(-1)?.setId
        if (id && (setSlots.get(id)?.size ?? 0) > 1) best.push(candidate)
        if (best.length === 12) break
      }
    }
    return best
  }
  const candidates = paths
    .flatMap((path) => {
      let looks: Look[] = [{ pieces: locked, score: 0, matches: 0 }]
      for (const key of [...path, 'Shoes']) {
        const options = groups.get(key)
        if (options) looks = extend(looks, options)
      }
      if (
        (layers.length || lockedTops.some((p) => role(p) === 'Either')) &&
        lockedTops.length < 2 &&
        !lockedTops.some((p) => role(p) === 'Mid layer') &&
        brief.weather !== 'Hot' &&
        (['Cool', 'Cold', 'Snowy'].includes(brief.weather) || random() < 0.35)
      ) {
        looks = looks.flatMap((look) =>
          look.pieces.some((p) => p.kind === 'Tops') ? extend([look], tops) : [look],
        )
      }
      return looks.flatMap((look) => {
        const core = look.pieces
        const selected = new Set(
          [...draws].filter(([kind, roll]) => roll < inclusion(kind, brief, core)).map(([kind]) => kind),
        )
        const eligible = optional.filter((p) => {
          if (p.kind === 'Hosiery' && core.some((q) => ['Sandals', 'Slippers'].includes(q.format ?? '')))
            return false
          return !core.some((q) => conflicts(q, p))
        })
        const available = eligible.filter(
          (p) =>
            selected.has(p.kind) || (brief.preferSets && p.setId && core.some((q) => q.setId === p.setId)),
        )
        // A sparse wardrobe may have only optional pieces to offer.
        if (!available.length && !core.length) return extend([look], eligible, true)
        let variants = [look]
        for (const kind of ['Outerwear', 'Bags']) {
          const options = available.filter((p) => p.kind === kind)
          if (options.length) variants = extend(variants, options, kind === 'Bags')
        }
        const accents = available.filter((p) => !['Outerwear', 'Bags'].includes(p.kind))
        const count = adventure === 'Safe' ? 1 : 2
        for (let i = 0; i < count && accents.length; i++) variants = extend(variants, accents, true)
        return variants
      })
    })
    .filter((l) => l.pieces.length > locked.length)
  // Average everyday suitability per piece, but keep the value of a coordinated
  // pair stable when the look also includes shoes, outerwear or accents.
  function rank(look: Look) {
    const added = look.pieces.length - locked.length
    const bonus = look.matches * setBonus
    return (look.score - bonus) / added + bonus / Math.min(added, 2)
  }
  const ranked = candidates.sort((a, b) => rank(b) - rank(a))
  const matches = ranked[0]?.matches ?? 0
  const result = ranked.find(
    (l) =>
      l.matches >= matches &&
      (l.pieces.length !== previous.length || l.pieces.some((p) => !previous.includes(p.uid))),
  )
  if (!result && matches)
    return {
      message: 'This look already uses the best matching set. Turn off set priority to try separates.',
    }
  if (!result)
    return {
      message: ranked.length
        ? 'This is the only combination found. Try changing your preferences or locks.'
        : 'No other available pieces fit. Try unlocking a piece or adding more to your wardrobe.',
    }
  const pieces = result.pieces
  const slots = pieces.map(slot)
  const missing = slots.includes(dress) ? [] : ['Tops', 'Bottoms'].filter((k) => !slots.includes(k))
  const message = missing.length
    ? 'Partial look · ' +
      (missing.length === 2
        ? 'Add a dress or separates to complete it.'
        : missing[0] === 'Tops'
          ? 'Add a top to complete it.'
          : 'Add bottoms to complete it.')
    : ''
  for (const [i, piece] of pieces.entries()) {
    if (locked.includes(piece)) continue
    for (const other of pieces.slice(0, i)) {
      const reason = assessPair(other, piece, brief.adventure).reasons[0]
      if (reason) {
        const pairing = pieceName(other) + ' + ' + pieceName(piece) + ' — ' + reason
        return { pieces, message: [message, pairing].filter(Boolean).join('\n') }
      }
    }
  }
  return { pieces, message }
}
