import { isReadOnly } from '../stores/connection.ts'
import { currentBeautyView, useNavigation } from '../stores/navigation.ts'
import { currentInventory } from '../api/library.ts'
import { selectRows, filterKey } from './collectionSelectors.ts'
import type { GridData } from '../stores/results.ts'

import { useSelection, endSelection, toggleSelected } from '../stores/selection.ts'
import type { ResultRow } from './types.ts'
import type { Product } from './types.ts'

import { useFilters, emptyFilters, type Criteria } from '../stores/filters.ts'
import { type Availability, setAvailability } from '../stores/availability.ts'

import { suggestions } from './suggestions.ts'
import { setsFor, wardrobeShape, showSet, isFashion } from './wardrobe.ts'
import { sortResults } from './ordering.ts'
import { shadeLibrary } from './shadeLibrary.ts'
import { cardLabels } from './cards.ts'

import { edit } from './editor.ts'

export function reconcileFilters() {
  const navigation = useNavigation.getState()
  const { fashion, fashionView } = navigation
  const view = currentBeautyView(navigation)
  if (
    useSelection.getState().library &&
    (isReadOnly() || currentInventory().items !== useSelection.getState().library)
  )
    endSelection()
  if (fashionView !== 'wardrobe') return
  if (view === 'playground') return
  const list = currentInventory().items.filter((p) => !p.archivedAt && isFashion(p) === fashion)
  const f = useFilters.getState()
  const valid = (value: string, field: string, brand = '') =>
    value && suggestions(field, brand, list).some((option) => filterKey(option) === value) ? value : ''
  const brand = valid(f.brandFilter, 'brand')
  const series = fashion ? '' : valid(f.seriesFilter, 'series', brand)
  const place = valid(f.placeFilter, 'place')
  const category = view === 'library' && f.category === 'Fragrances' ? '' : f.category
  const scentOnly = category === 'Fragrances'
  const setFilter =
    fashion && (['sets', 'solo'].includes(f.setFilter) || setsFor(list).has(f.setFilter)) ? f.setFilter : ''
  const filters = {
    ...f,
    brandFilter: brand,
    seriesFilter: series,
    placeFilter: place,
    setFilter,
    category,
    scentFilter: scentOnly ? f.scentFilter : '',
    ...(scentOnly ? { family: '', target: '', finish: '' } : {}),
  }
  useFilters.setState(filters)
}

export function collectionModel(
  items: Product[],
  filters: Criteria,
  availability: Availability,
  fashion: boolean,
  mode: boolean,
  order: string,
  readOnly: boolean,
  revision: number,
) {
  const list = items.filter((p) => !p.archivedAt && isFashion(p) === fashion)
  const sets = setsFor(list)
  const sort = filters.target && order === 'similar' ? '' : order
  const { brandFilter: brand, seriesFilter: series, placeFilter: place, setFilter, category } = filters
  const { query, aestheticFilter: aesthetic, wearFilter: wear, seasonFilter, scentFilter, finish } = filters
  const q = query.trim()
  const { rows, totals } = selectRows(list, filters, availability, fashion, mode)
  const activeCount = [
    q,
    brand,
    series,
    place,
    aesthetic,
    wear,
    availability !== 'all',
    setFilter,
    fashion && seasonFilter,
    scentFilter,
    category,
    finish,
    filters.family || filters.target,
  ].filter(Boolean).length
  const activeLabel =
    filters.family || filters.target
      ? (filters.family || 'Custom') + (activeCount > 1 ? ' +' + (activeCount - 1) : '')
      : activeCount
        ? activeCount + ' active'
        : ''

  sortResults(rows, sort)
  const productCount = mode ? new Set(rows.map((row) => row.i)).size : rows.length
  const shadeCount = mode
    ? rows.length
    : rows.reduce((n, row) => n + (row.matches.length || row.p.shades.length), 0)
  const products = productCount + (fashion ? ' item' : ' product') + (productCount === 1 ? '' : 's')
  const shades = shadeCount + (shadeCount === 1 ? ' shade' : ' shades')
  const count = !activeCount
    ? ''
    : (mode ? shades + ' across ' + products : !shadeCount ? products : products + ' \u00b7 ' + shades) +
      (filters.target ? ' near ' + filters.target : '')

  let grid: GridData
  if (fashion && !list.length && revision >= 0) {
    grid = {
      kind: 'empty',
      art: wardrobeShape('Clothing'),
      message: readOnly
        ? 'No fashion items yet.'
        : 'Tap + to add clothing, shoes, bags, jewellery or accessories.',
    }
  } else if (!rows.length) {
    grid = {
      kind: 'empty',
      message:
        list.length && filters.family
          ? 'No ' + filters.family.toLowerCase() + ' shades found with these filters.'
          : list.length && filters.target
            ? 'No close shades found. Try another colour.'
            : list.length
              ? 'No matches. Try changing your filters.'
              : 'Add your first product to start your library.',
    }
  } else if (mode)
    grid = { kind: 'shades', rows, groups: shadeLibrary(rows, filters.target, filters.family, sort) }
  else {
    grid = {
      kind: 'products',
      cards: rows.map((row) => {
        const set = sets.get(row.p.setId || '')
        return productCard(row, set ? { name: set.name, count: set.pieces.length } : undefined)
      }),
    }
  }
  return { grid, count, activeLabel, totals }
}
export function activateRow({ p, j, matches }: ResultRow, set = false) {
  if (useSelection.getState().library) toggleSelected(p)
  else if (set && useNavigation.getState().fashion) showSet(p)
  else edit(p, j, matches)
}
export function reset() {
  useFilters.setState(emptyFilters)
  setAvailability('all')
}

export function productCard(row: ResultRow, set?: { name: string; count: number }) {
  const p = row.p
  const fashion = isFashion(p)
  const labels = cardLabels(p)
  return {
    row,
    labels,
    fashion,
    shape: fashion ? wardrobeShape(p.kind) : '',
    set,
    label: [p.brand, fashion ? p.setName : p.series, labels.heading, p.colourLabel]
      .filter(Boolean)
      .join(' · '),
  }
}
