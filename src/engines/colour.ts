export interface Colour {
  hue: number
  chroma: number
  lightness: number
}
export function rgb(c: string) {
  return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
}
export function lab(hex: string) {
  const [r, g, b] = rgb(hex).map((n) => (n <= 10 ? n / 3294.6 : ((n / 255 + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
export const families = {
  Red: '#c83243',
  Pink: '#e785a2',
  Orange: '#ec8242',
  Yellow: '#e8bd36',
  Green: '#579364',
  Blue: '#5686c7',
  Purple: '#9254aa',
  Brown: '#89513a',
  Neutral: '#999491',
}
export function oklch(hex: string) {
  const [lightness, a, b] = lab(hex)
  return { lightness, chroma: Math.hypot(a, b), hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }
}
export function colourFamily(hex: string, coordinates = oklch(hex)) {
  const { lightness, chroma, hue } = coordinates
  if (chroma < 0.019 || lightness < 0.12) return 'Neutral'
  if (hue >= 33 && hue < 78) {
    if (lightness < 0.54 || (lightness < 0.8 && chroma < 0.125 * lightness)) return 'Brown'
    return 'Orange'
  }
  if (hue >= 78 && hue < 122) return 'Yellow'
  if (hue >= 122 && hue < 188) return 'Green'
  if (hue >= 188 && hue < 280) return 'Blue'
  if (hue >= 280 && hue < 330) return 'Purple'
  if (hue >= 330 && hue < 350) return 'Pink'
  return lightness >= 0.71 || (lightness >= 0.55 && chroma < 0.125) ? 'Pink' : 'Red'
}
export const matchLimit = 0.075
export function distance(c: string, reference?: number[] | null) {
  if (!reference) return 0
  const [L, a, b] = lab(c),
    [T, x, y] = reference
  const chroma = Math.hypot(a, b),
    wanted = Math.hypot(x, y)
  if (Math.min(chroma, wanted) > 0.022 && a * x + b * y < chroma * wanted * Math.cos(Math.PI / 6))
    return Infinity
  return Math.hypot(L - T, 1.25 * (a - x), 1.25 * (b - y))
}
export function shadeGap(a: Colour, b: Colour) {
  const arc = Math.sin(((a.hue - b.hue) * Math.PI) / 360)
  return (a.lightness - b.lightness) ** 2 + (a.chroma - b.chroma) ** 2 + 4 * a.chroma * b.chroma * arc * arc
}
export function orderBySimilarity<T extends Colour>(tiles: T[]) {
  // Start at the lightest shade and follow the nearest unused colour.
  // Sorting first makes ties stable regardless of product insertion order.
  tiles.sort((a, b) => b.lightness - a.lightness || a.hue - b.hue || a.chroma - b.chroma)
  for (let i = 1; i < tiles.length - 1; i++) {
    const last = tiles[i - 1]
    let best = i,
      gap = shadeGap(last, tiles[i])
    for (let j = i + 1; j < tiles.length && gap > 0; j++) {
      const candidate = shadeGap(last, tiles[j])
      if (candidate < gap) {
        gap = candidate
        best = j
      }
    }
    if (best !== i) tiles.splice(i, 0, tiles.splice(best, 1)[0])
  }
}
export function orderGradient<T extends Colour>(tiles: T[]) {
  tiles.sort((a, b) => b.lightness - a.lightness || a.hue - b.hue || a.chroma - b.chroma)
  const rise = (a: Colour, b?: Colour) => (b ? Math.max(0, b.lightness - a.lightness) ** 2 : 0)
  const gap = (a: Colour, b?: Colour) => (b ? shadeGap(a, b) + rise(a, b) : 0)
  for (let pass = 0; pass < 6; pass++) {
    let changed = false
    for (let i = 1; i < tiles.length - 1; i++) {
      const left = tiles[i - 1],
        first = tiles[i]
      let low = first.lightness,
        high = low,
        best = i,
        gain = 0,
        reverseCost = 0
      for (let j = i + 1; j < Math.min(i + 32, tiles.length); j++) {
        const last = tiles[j],
          right = tiles[j + 1]
        low = Math.min(low, last.lightness)
        high = Math.max(high, last.lightness)
        if (high - low > 0.05) break
        reverseCost += rise(last, tiles[j - 1]) - rise(tiles[j - 1], last)
        // Internal colour distances are unchanged by reversing the run.
        // Penalise uphill movement so tiny colour gains don't cause zigzags.
        const improvement = gap(left, first) + gap(last, right) - gap(left, last) - gap(first, right)
        const score = improvement - reverseCost
        if (score > gain + 1e-10) {
          gain = score
          best = j
        }
      }
      if (best !== i) {
        tiles.splice(i, best - i + 1, ...tiles.slice(i, best + 1).reverse())
        changed = true
      }
    }
    if (!changed) break
  }
}
