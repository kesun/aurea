import { seasonLabel } from './collectionSelectors.ts'
import type { Product } from './types.ts'
import { productTitle, productType } from '../../domain/products.ts'
import { byName } from '../../domain/controls.ts'
import { stockLabel } from './stock.ts'

export function cardLabels(p: Product) {
  const line = [p.brand, p.collection === 'fashion' ? '' : p.series].filter(Boolean).join(' \u00b7 ')
  const heading = productTitle(p)
  const types = [p.kind, productType(p)]
    .filter((v, i, all) => v && byName(v, heading) !== 0 && all.findIndex((t) => byName(t!, v) === 0) === i)
    .join(' · ')
  const caption = [types, p.setAside ? 'Set aside' : '', stockLabel(p)].filter(Boolean)
  const title = [line, heading, p.colourLabel, types, p.collection === 'fashion' ? seasonLabel(p) : p.detail]
    .filter(Boolean)
    .join(' / ')
  return { line, heading, title, caption }
}
