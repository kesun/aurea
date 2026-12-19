import { filterKey } from './collectionSelectors.ts'
import { useHistoryMenu } from '../stores/autocomplete.ts'
import { session } from './session.ts'
import { isFashion } from './wardrobe.ts'
import { byName, $ } from './controls.ts'

import type { Product } from './types.ts'
import { setHubbyMode } from './preferences.ts'
import { showHair } from './hairstyles.ts'
import { render } from './collection.ts'
import { syncFormat } from './editorOptions.ts'
import { draw } from './sampling.ts'

export function suggestions(
  field: string,
  brand = '',
  source = session.items.filter((p) => isFashion(p) === session.fashion),
) {
  const names = new Map()
  if (field === 'place') source = [...source].sort((a, b) => placeOrder(b) - placeOrder(a))
  for (const p of source) {
    if (brand && p.brand.trim().toLowerCase() !== brand) continue
    const value = String(p[field] ?? '').trim(),
      key = value.toLowerCase()
    if (value && !names.has(key)) names.set(key, value)
  }
  return field === 'place' ? [...names.values()] : [...names.values()].sort(byName)
}

function historyValues(field: string, query = '') {
  const brand = filterKey($('brand').value),
    series = filterKey($('series').value),
    name = filterKey($('name').value)
  const term = filterKey(query)
  let source = session.items.filter((p) => isFashion(p) === session.fashion)
  if (field !== 'brand' && field !== 'place') {
    const matchingBrand = source.filter((p) => filterKey(p.brand) === brand)
    if (brand && matchingBrand.length) source = matchingBrand
    if (!session.fashion && (field === 'name' || field === 'colourLabel') && series) {
      const same = source.filter((p) => filterKey(p.series) === series)
      if (same.length) source = same
    }
    if (field === 'colourLabel' && name) {
      const same = source.filter((p) => filterKey(p.name) === name)
      if (same.length) source = same
    }
  }
  const matches = suggestions(field, '', source).filter((v) => filterKey(v).includes(term))
  return field === 'place'
    ? matches
    : matches.sort((a, b) => Number(filterKey(b).startsWith(term)) - Number(filterKey(a).startsWith(term)))
}

// Older products retain their newest-first inventory order until a location is used.
export const placeOrder = (p: Product) => (Number.isSafeInteger(p.placeOrder) ? p.placeOrder! : 0)

export function rememberPlace(p: Product, previous?: Product) {
  if (!p.place) return
  if (session.placePicked || filterKey(p.place) !== filterKey(previous?.place)) {
    p.placeOrder = session.items.reduce((max, item) => Math.max(max, placeOrder(item)), 0) + 1
  } else if (previous?.placeOrder) p.placeOrder = previous.placeOrder
}

export function bindSuggestions(signal: AbortSignal) {
  useHistoryMenu.setState({
    lookup: historyValues,
    choosePlace: () => {
      session.placePicked = true
    },
  })
  session.dismissHistory = () => useHistoryMenu.setState({ active: null })
  if (typeof window !== 'undefined') {
    window.addEventListener(
      'storage',
      (event) => {
        if (event.key !== 'aurea-hubby-mode') return
        setHubbyMode(event.newValue === 'true')
        if ($('hairDialog').open) showHair(session.hairActive!)
        render()
        if ($('editor').open) {
          if ($('review').open) $('review').close()
          for (const field of document.querySelectorAll<HTMLInputElement>('#product input,#product select'))
            field.disabled = session.hubbyMode
          syncFormat()
          $('heading').textContent = session.hubbyMode
            ? 'View only'
            : session.current < 0
              ? 'New product'
              : 'Edit product'
          if (session.hubbyMode) {
            session.choosing = false
            session.pendingRef = null
            session.photoAction = 'select'
            session.dismissHistory()
          }
          draw()
        }
      },
      { signal },
    )
  }
}
