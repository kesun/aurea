function setSearchOpen(open: boolean, hair = false) {
  const [panel, button, clear, active, key] = hair
    ? ['hairPanel', 'hairToggle', 'hairClear', 'hairActive', 'aurea-hair-search-open']
    : ['filterPanel', 'filterToggle', 'clearFilters', 'activeFilters', 'aurea-search-open']
  $(panel).hidden = !open
  $(button).setAttribute('aria-expanded', String(open))
  $(clear).hidden = open || !$(active).textContent
  try {
    localStorage.setItem(key, String(open))
  } catch {}
}

export const galleryKeys = ['aurea-gallery', 'aurea-shade-gallery', 'aurea-fashion-gallery']

export const galleryViews = galleryKeys.map((key) => {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
})

export function bindGrid() {
  $('hairToggle').onclick = () => setSearchOpen($('hairPanel').hidden, true)

  try {
    setSearchOpen(localStorage.getItem('aurea-hair-search-open') !== 'false', true)
  } catch {}

  try {
    setSearchOpen(localStorage.getItem('aurea-search-open') !== 'false')
  } catch {}

  $('filterToggle').onclick = () => setSearchOpen($('filterPanel').hidden)

  $('clearFilters').onclick = reset
}

import { $ } from './controls.ts'
import { reset } from './collection.ts'
