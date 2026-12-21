import { colourFamily, oklch } from './colour.ts'
import { suitableOccasions } from '../domain/style.ts'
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
  let score = p.aesthetics?.some((t) => h.tags.includes(t)) ? 3 : 0
  const occasions = suitableOccasions(a?.Formality, p.occasions)
  if (suitableOccasions(h.formality).some((o) => occasions.includes(o))) score++
  if (a?.Neckline === 'High' && h.neck === 'Open') score++
  if (p.format === 'Earrings' && a?.['Visual prominence'] === 'Statement' && h.ears === 'Visible') score++
  return score
}

export function pairingReasons(a: Item, b: Item) {
  const reasons: string[] = []
  const x = itemTraits(a),
    y = itemTraits(b)
  if (a.aesthetics?.some((t) => b.aesthetics?.includes(t))) reasons.push('Shared aesthetic')
  const occasions = suitableOccasions(b.attributes?.Formality, b.occasions)
  if (suitableOccasions(a.attributes?.Formality, a.occasions).some((o) => occasions.includes(o)))
    reasons.push('Shared occasion')
  if (x.Temperature && x.Temperature === y.Temperature) reasons.push('Matching colour temperature')
  const prominence = [a.attributes?.['Visual prominence'], b.attributes?.['Visual prominence']]
  if (prominence.includes('Statement') && prominence.includes('Subtle')) reasons.push('Balanced accents')
  const top = a.kind === 'Tops' ? a : b.kind === 'Tops' ? b : undefined
  const bottom = a.kind === 'Bottoms' ? a : b.kind === 'Bottoms' ? b : undefined
  if (top?.attributes?.Fit === 'Oversized' && bottom?.attributes?.Silhouette === 'Slim')
    reasons.push('Balanced silhouette')
  return reasons
}
