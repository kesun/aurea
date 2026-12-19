import { seasonLabel } from './collectionSelectors.ts'
import { useSorting } from '../stores/filters.ts'
import { session } from './session.ts'
import { byName } from './controls.ts'
import type { ResultRow } from './types.ts'
import { lab } from '../../engines/colour.ts'
import { productTitle } from '../../domain/products.ts'
import { isFashion } from './wardrobe.ts'

const commonSort = { brand: 'Brand', kind: 'Category', name: 'Product name A–Z', reverse: 'Product name Z–A' }

const sortChoices = { ...commonSort, series: 'Series' }

export const sortViews = [
  { ...sortChoices, most: 'Most shades', fewest: 'Fewest shades' },
  { ...sortChoices, dark: 'Dark to light', light: 'Light to dark', finish: 'Finish', similar: 'Similarity' },
  {
    ...commonSort,
    setName: 'Set',
    format: 'Item type',
    detail: 'Season',
    size: 'Size',
    material: 'Material',
  },
]

export function sortIndex() {
  return session.fashion ? 2 : Number(session.mode)
}
export function currentSort() {
  const key = useSorting.getState().keys[sortIndex()]
  return session.target && key === 'similar' ? '' : key
}
export function changeSort(index: number, key: string) {
  if (key && !Object.hasOwn(sortViews[index], key)) return
  useSorting.setState(({ keys }) => ({ keys: keys.map((v, i) => (i === index ? key : v)) }))
  try {
    localStorage.setItem('aurea-sort-' + index, key)
  } catch {}
}
export function sortResults(rows: ResultRow[], key: string) {
  if (!key || key === 'similar') return rows.sort((a, b) => a.d - b.d)
  if (key === 'light' || key === 'dark') {
    for (const row of rows) row.lightness = lab(row.s!.c)[0]
    return rows.sort((a, b) => (a.lightness! - b.lightness!) * (key === 'light' ? -1 : 1))
  }
  rows.sort((a, b) => {
    const name = byName(productTitle(a.p), productTitle(b.p))
    if (key === 'reverse') return -name
    if (key === 'name') return name
    if (key === 'most' || key === 'fewest')
      return (a.p.shades.length - b.p.shades.length) * (key === 'most' ? -1 : 1) || name
    const value = (row: ResultRow) =>
      (key === 'finish'
        ? row.s!.f
        : key === 'detail' && isFashion(row.p)
          ? seasonLabel(row.p)
          : String(row.p[key] ?? '')
      )?.trim() || ''
    const x = value(a),
      y = value(b)
    return Number(!x) - Number(!y) || byName(x, y) || name
  })
}
useSorting.setState({
  keys: sortViews.map((choices, i) => {
    try {
      const key = localStorage.getItem('aurea-sort-' + i)
      if (key && Object.hasOwn(choices, key)) return key
    } catch {}
    return ''
  }),
})
