import { aestheticMatch, suitableOccasions, type StyleFields } from '../domain/style.ts'

const themes: Record<string, string> = {
  Romantic: 'Coquette',
  Princess: 'Coquette',
  Cottagecore: 'Coquette',
  Balletcore: 'Coquette',
  Fairytale: 'Soft glam',
  Elegant: 'Soft glam',
  Vintage: 'Soft glam',
  Parisian: 'Soft glam',
  Academia: 'Natural',
  Minimalist: 'Natural',
  Bohemian: 'Natural',
  Preppy: 'Natural',
  Streetwear: 'Y2K',
  Edgy: 'Bold',
}
export const themeFor = (tag: string) => themes[tag] ?? tag

export type BeautyStyle = StyleFields & { occasions?: string[] }

// A tie-breaker among products already suitable for the requested shade or scent.
export function beautyAffinity(p: BeautyStyle, theme: string, occasion = '') {
  const traits = p.attributes
  const direct = aestheticMatch(p, (tag) => tag === theme)
  const related = aestheticMatch(p, (tag) => themeFor(tag) === theme)
  let score = Math.max(1.5 * direct, related)
  const occasions = suitableOccasions(traits?.Formality, p.occasions)
  if (occasion && occasions.length) score += occasions.includes(occasion) ? 0.8 : -0.6
  const prominent = traits?.['Visual prominence']
  if (prominent && prominent !== 'Moderate') {
    const statement = prominent === 'Statement'
    if (theme === 'Natural') score += statement ? -0.6 : 0.35
    if (theme === 'Bold' || theme === 'Goth') score += statement ? 0.35 : -0.2
  }
  return score
}
