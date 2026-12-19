import { session } from './session.ts'
import { $, byName } from './controls.ts'
import type { ResultRow } from './types.ts'
import { lab } from '../../engines/colour.ts'
import { productTitle } from '../../domain/products.ts'
import { isFashion, seasonLabel } from './wardrobe.ts'
import { render } from './collection.ts'

const commonSort = { brand: 'Brand', kind: 'Category', name: 'Product name A–Z', reverse: 'Product name Z–A' }

const sortChoices = { ...commonSort, series: 'Series' }

const sortViews = [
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

export const sortKeys = ['', '', '']

export function currentSort() {
  const i = session.fashion ? 2 : Number(session.mode),
    select = $('sortOrder'),
    choices = sortViews[i]
  const label = session.target
    ? 'Closest match'
    : session.mode
      ? 'Similarity + lightness'
      : 'Last added first'
  const options =
    '<option value="">' +
    label +
    '</option>' +
    Object.entries(choices)
      .filter(([key, name]) => name !== label && !(session.target && key === 'similar'))
      .sort((a, b) => byName(a[1], b[1]))
      .map(([key, name]) => '<option value="' + key + '">' + name + '</option>')
      .join('')
  if (select.innerHTML !== options) select.innerHTML = options
  const key = session.target && sortKeys[i] === 'similar' ? '' : sortKeys[i]
  select.value = choices[key as keyof typeof choices] === label ? '' : key
  return key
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
export function bindOrdering() {
  for (const [i, choices] of sortViews.entries()) {
    try {
      const key = localStorage.getItem('aurea-sort-' + i)
      if (key && Object.hasOwn(choices, key)) sortKeys[i] = key
    } catch {}
  }

  $('sortOrder').onchange = () => {
    const i = session.fashion ? 2 : Number(session.mode)
    sortKeys[i] = $('sortOrder').value
    try {
      localStorage.setItem('aurea-sort-' + i, sortKeys[i])
    } catch {}
    render()
  }
}
