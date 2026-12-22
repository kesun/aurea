import { materialNames } from '../../domain/materials.ts'
import { useNavigation } from '../stores/navigation.ts'
import { currentInventory } from '../api/library.ts'
import { useEditorDraft } from '../stores/editor.ts'
import { filterKey } from './collectionSelectors.ts'

import { isFashion } from './wardrobe.ts'
import { byName } from './controls.ts'

import type { Product } from './types.ts'

function collectionItems() {
  const fashion = useNavigation.getState().world === 'fashion'
  return currentInventory().items.filter((p) => isFashion(p) === fashion)
}

export function suggestions(field: string, brand = '', source = collectionItems()) {
  const names = new Map()
  if (field === 'place') source = [...source].sort((a, b) => placeOrder(b) - placeOrder(a))
  for (const p of source) {
    if (brand && p.brand.trim().toLowerCase() !== brand) continue
    const value = String(p[field as keyof typeof p] ?? '').trim(),
      key = value.toLowerCase()
    if (value && !names.has(key)) names.set(key, value)
  }
  return field === 'place' ? [...names.values()] : [...names.values()].sort(byName)
}

export function historyValues(field: string, query = '') {
  const draft = useEditorDraft.getState()
  const brand = filterKey(draft.brand),
    series = filterKey(draft.series),
    name = filterKey(draft.name)
  const term = filterKey(query)
  let source = collectionItems()
  if (['series', 'name', 'colourLabel'].includes(field)) {
    const matchingBrand = source.filter((p) => filterKey(p.brand) === brand)
    if (brand && matchingBrand.length) source = matchingBrand
    if (
      useNavigation.getState().world !== 'fashion' &&
      (field === 'name' || field === 'colourLabel') &&
      series
    ) {
      const same = source.filter((p) => filterKey(p.series) === series)
      if (same.length) source = same
    }
    if (field === 'colourLabel' && name) {
      const same = source.filter((p) => filterKey(p.name) === name)
      if (same.length) source = same
    }
  }
  const saved = suggestions(field === 'itemSize' ? 'size' : field, '', source)
  const options = field === 'material' ? materialNames(saved.join(',')).sort(byName) : saved
  const selected = new Set(field === 'material' ? draft.materials.map(filterKey) : [])
  const matches = options.filter((v) => !selected.has(filterKey(v)) && filterKey(v).includes(term))
  return field === 'place'
    ? matches
    : matches.sort((a, b) => Number(filterKey(b).startsWith(term)) - Number(filterKey(a).startsWith(term)))
}

export const placeOrder = (p: Product) => p.placeOrder ?? 0

export function rememberPlace(p: Product, previous?: Product) {
  if (!p.place) return
  if (useEditorDraft.getState().placePicked || filterKey(p.place) !== filterKey(previous?.place)) {
    p.placeOrder = currentInventory().items.reduce((max, item) => Math.max(max, placeOrder(item)), 0) + 1
  } else if (previous?.placeOrder) p.placeOrder = previous.placeOrder
}
