import { materialNames } from '../domain/materials.ts'
import { attributes } from '../domain/styleGuide.ts'
import { colourFamily, oklch, shadeGap } from './colour.ts'
import { aestheticMatch, aestheticWeight, suitableOccasions } from '../domain/style.ts'
import type { Item } from '../shared/inventory.ts'
import type { hairCatalogue } from '../domain/hairstyles.ts'

export function colourTraits(hex?: string) {
  if (!hex) return {}
  const colour = oklch(hex)
  const neutral = colourFamily(hex, colour) === 'Neutral'
  return {
    Temperature: neutral ? 'Neutral' : colour.hue >= 15 && colour.hue < 145 ? 'Warm' : 'Cool',
    Intensity: neutral || colour.chroma < 0.06 ? 'Muted' : colour.chroma < 0.15 ? 'Moderate' : 'Vibrant',
  }
}
export function itemTraits(p: Item) {
  const colours = p.collection === 'fashion' ? p.colours : p.shades.map((s) => s.c)
  return { ...colourTraits(colours?.length === 1 ? colours[0] : undefined), ...p.attributes }
}
export function availableForStyling(p: Item) {
  return !p.archivedAt && !p.setAside && (!p.wearState || p.wearState === 'Available')
}

export function hairAffinity(p: Item, h: (typeof hairCatalogue)[number]) {
  const a = p.attributes
  let score = 3 * aestheticMatch(p, (t) => h.tags.includes(t))
  const occasions = suitableOccasions(a?.Formality, p.occasions)
  if (suitableOccasions(h.formality).some((o) => occasions.includes(o))) score++
  if (a?.Neckline === 'High' && h.neck === 'Open') score++
  if (p.format === 'Earrings' && a?.['Visual prominence'] === 'Statement' && h.ears === 'Visible') score++
  return score
}

export const adventures = ['Safe', 'Balanced', 'Experimental'] as const
export type Adventure = (typeof adventures)[number]
export function occasionsFor(p: Item) {
  return suitableOccasions(p.attributes?.Formality, p.occasions)
}
export function pieceName(p: Item) {
  return p.name || [p.brand, p.format || p.kind].filter(Boolean).join(' ')
}
const formality = Object.keys(attributes.Formality.options)
export function palettePair(a: string[], b: string[], adventure: Adventure) {
  let best = Infinity
  let text = ''
  for (const first of a) {
    const x = oklch(first)
    for (const second of b) {
      const y = oklch(second)
      const gap = shadeGap(x, y)
      if (gap >= best) continue
      best = gap
      const family = colourFamily(first, x).toLowerCase()
      const angle = Math.abs(x.hue - y.hue)
      const arc = Math.min(angle, 360 - angle)
      if (gap < 0.003) text = 'Repeats a ' + family + ' shade'
      else if (family === 'neutral' || colourFamily(second, y) === 'Neutral')
        text = Math.abs(x.lightness - y.lightness) > 0.38 ? 'Light and dark contrast' : ''
      else if (arc < 18) text = 'Tonal colour pairing'
      else if (arc < 55) text = 'Neighbouring colours'
      else if (arc > 150) text = 'Complementary colours'
      else text = ''
    }
  }
  const contrast = text === 'Complementary colours' || text === 'Light and dark contrast'
  const score = !text
    ? 0
    : contrast
      ? adventure === 'Experimental'
        ? 5
        : adventure === 'Safe'
          ? 1
          : 3
      : adventure === 'Safe'
        ? 4
        : 2
  return { text, score }
}

// The generator and the wardrobe badges use the same evidence. Unknown fields are neutral.
export function assessPair(a: Item, b: Item, adventure: Adventure = 'Balanced') {
  const reasons: string[] = []
  let score = 0
  function reward(reason: string, weight = 2) {
    reasons.push(reason)
    score += weight
  }
  const safe = adventure === 'Safe',
    bold = adventure === 'Experimental'
  const x = a.attributes ?? {},
    y = b.attributes ?? {}
  let shared = ''
  let overlap = 0
  for (const tag of a.aesthetics ?? []) {
    const strength = Math.min(aestheticWeight(a, tag), aestheticWeight(b, tag))
    if (strength > overlap) {
      shared = tag
      overlap = strength
    }
  }
  if (shared) reward('Shared aesthetic · ' + shared, 3 * overlap)
  else if (bold && a.aesthetics?.length && b.aesthetics?.length) reward('Mixed aesthetics', 2)
  const occasions = occasionsFor(b)
  const occasion = occasionsFor(a).find((o) => occasions.includes(o))
  if (occasion) reward('Shared occasion · ' + occasion)
  const f = formality.indexOf(x.Formality),
    g = formality.indexOf(y.Formality)
  if (f >= 0 && g >= 0) {
    const gap = Math.abs(f - g)
    if (!gap) reward('Matching formality', 1)
    else if (gap >= 2) {
      if (bold && gap === 2) reward('Dressy and casual contrast', 1)
      else score -= safe ? 5 : 2
    }
  }
  if (a.collection === 'fashion' && b.collection === 'fashion') {
    if (a.setId && a.setId === b.setId) reasons.push('Matching set · ' + a.setName)
    const materials = materialNames(b.material.toLowerCase())
    const common = materialNames(a.material).find((m) => materials.includes(m.toLowerCase()))
    if (common) reward('Matching material · ' + common)
    if (x.Decoration && x.Decoration === y.Decoration && !['Plain', 'Other'].includes(x.Decoration))
      reward('Repeated detail · ' + x.Decoration, 1)
    const necklace = ['Necklace', 'Pendant'].includes(a.format ?? '')
      ? x
      : ['Necklace', 'Pendant'].includes(b.format ?? '')
        ? y
        : undefined
    const neckline = x.Neckline ?? y.Neckline
    if (necklace && neckline) {
      const length = necklace['Jewellery length']
      if (
        (neckline === 'High' && length === 'Long') ||
        (['V-neck', 'Wrap', 'Sweetheart'].includes(neckline) && length === 'Pendant') ||
        (['Off shoulder', 'Strapless', 'Boat'].includes(neckline) &&
          ['Choker', 'Collarbone'].includes(length))
      )
        reward('Necklace follows the neckline')
      if (neckline === 'High' && length === 'Choker') score -= 3
    }
    if (a.seasons.length && b.seasons.length && !a.seasons.some((s) => b.seasons.includes(s))) score -= 3
  }
  const colour = palettePair(a.colours ?? [], b.colours ?? [], adventure)
  if (colour.text) reward(colour.text, colour.score)
  const ta = itemTraits(a),
    tb = itemTraits(b)
  if (ta.Temperature && ta.Temperature === tb.Temperature) reward('Matching colour temperature', 1)
  if (
    ta.Intensity &&
    tb.Intensity &&
    [ta.Intensity, tb.Intensity].includes('Muted') &&
    [ta.Intensity, tb.Intensity].includes('Vibrant')
  )
    reward('Muted and vivid contrast', 1)
  if (x['Intended use'] === 'Activewear' && y['Intended use'] === 'Activewear')
    reward('Coordinated activewear', 4)
  const prominence = [x['Visual prominence'], y['Visual prominence']]
  if (prominence.includes('Statement') && prominence.includes('Subtle')) reward('Balanced accents')
  if (prominence.every((p) => p === 'Statement')) score -= bold ? 0 : safe ? 5 : 3
  if (x.Pattern && y.Pattern && ![x.Pattern, y.Pattern].includes('Other')) {
    if ((x.Pattern === 'Solid') !== (y.Pattern === 'Solid')) reward('Print balanced by a solid')
    else if (x.Pattern !== y.Pattern) {
      if (bold) reward('Mixed prints')
      else score -= safe ? 5 : 2
    }
  }
  if (x.Hardware && x.Hardware === y.Hardware && !['None', 'Mixed'].includes(x.Hardware))
    reward('Matching hardware · ' + x.Hardware)
  const top = a.kind === 'Tops' ? x : b.kind === 'Tops' ? y : undefined
  const bottom = a.kind === 'Bottoms' ? x : b.kind === 'Bottoms' ? y : undefined
  const outer = a.kind === 'Outerwear' ? x : b.kind === 'Outerwear' ? y : undefined
  if (top && bottom) {
    if (top.Fit === 'Oversized' && bottom.Silhouette === 'Wide' && !bold) score -= safe ? 3 : 1
    if (top.Length === 'Longline' && ['Slim', 'Pencil'].includes(bottom.Silhouette))
      reward('Long line over a narrow cut')
    if (
      (top.Fit === 'Oversized' && bottom.Silhouette === 'Slim') ||
      (top.Fit === 'Fitted' && bottom.Silhouette === 'Wide')
    )
      reward('Balanced silhouette', 3)
    if (top.Length === 'Cropped' && bottom.Rise === 'High') reward('Cropped top and high waist', 3)
  }
  if (outer && top) {
    const bulky =
      top.Fit === 'Oversized' ||
      top['Fabric weight'] === 'Heavy' ||
      (top.Sleeves === 'Long' && top.Fit === 'Relaxed')
    if (bulky && outer.Layering === 'Room for knitwear') reward('Room for layers', 3)
    if (bulky && outer.Layering === 'Room for a light top') score -= 5
  }
  return { score, reasons }
}
