import type { ShadeGroup } from '../stores/results.ts'
import type { ResultRow } from './types.ts'
import { session } from './session.ts'
import { families, oklch, colourFamily, orderGradient, orderBySimilarity } from '../../engines/colour.ts'
import { currentSort } from './ordering.ts'
import type { Shade } from '../../shared/inventory.ts'
import { productTitle } from '../../domain/products.ts'
import { finishIcon } from './controls.ts'

// Squared OKLab distance in polar coordinates. Hue wraps at 360° and
// contributes less when either colour is nearly neutral.

// Keep every inversion within five OKLCH lightness points. Start in
// lightness order, then reverse short runs to smooth both joins at once.

export function shadeLibrary(rows: ResultRow[]) {
  // Keep each tile's original result index so a sorted tile opens the right pan.
  const groups = new Map()
  const order = session.target ? ['Closest matches'] : Object.keys(families)
  for (const name of order) groups.set(name, [])
  rows.forEach(({ s }, index) => {
    const coords = session.target ? null : oklch(s!.c)
    const key = session.target ? 'Closest matches' : colourFamily(s!.c, coords!)
    groups.get(key).push({ index, ...coords })
  })
  const result: ShadeGroup[] = []
  for (const [name, tiles] of groups) {
    if (!tiles.length) continue
    if (!session.target && !currentSort()) orderGradient(tiles)
    else if (!session.target && currentSort() === 'similar') orderBySimilarity(tiles)
    const cards = tiles.map(({ index }: { index: number }) => {
      const { s, p } = rows[index] as ResultRow & { s: Shade }
      const label = [productTitle(p), p.colourLabel].filter(Boolean).join(' \u00b7 ')
      const details = [
        p.extraPhotos?.length && s.point ? 'Photo ' + ((s.tier ?? 0) + 1) : '',
        s.f === 'Unknown' ? '' : s.f,
      ]
        .filter(Boolean)
        .join(' \u00b7 ')

      return {
        index,
        colour: s.c,
        icon: finishIcon(s.f),
        brand: [p.brand, p.series].filter(Boolean).join(' · '),
        title: label,
        detail: details,
      }
    })
    result.push({ name: session.family ? '' : name, count: tiles.length !== rows.length, tiles: cards })
  }
  return result
}
