import { session } from './session.ts'
import { isFashion } from './wardrobe.ts'
import { byName, $ } from './controls.ts'
import { filterKey } from './catalog.ts'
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

function setupHistory(input: HTMLInputElement) {
  const field = input.id,
    list = $(field + 'List'),
    toggle = input.nextElementSibling as HTMLButtonElement
  let cursor = -1,
    values: string[] = []
  function close() {
    list.hidden = true
    cursor = -1
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  function choose(i: number) {
    input.focus({ preventScroll: true })
    if (field === 'place') session.placePicked = true
    input.value = values[i]
    input.dispatchEvent(new Event('change', { bubbles: true }))
    close()
  }
  function show(query = '') {
    session.dismissHistory()
    session.dismissHistory = close
    values = historyValues(field, query)
    list.replaceChildren()
    values.forEach((value, i) => {
      const option = document.createElement('div')
      option.setAttribute('role', 'option')
      option.id = field + 'Opt' + i
      option.textContent = value
      option.onmousedown = (e) => e.preventDefault()
      option.onclick = () => choose(i)
      list.append(option)
    })
    if (!values.length) {
      if (query) {
        close()
        return
      }
      const empty = document.createElement('small')
      empty.textContent = 'No saved suggestions yet'
      list.append(empty)
    }
    list.hidden = false
    list.scrollTop = 0
    input.setAttribute('aria-expanded', 'true')
    const box = input.getBoundingClientRect(),
      modal = $('editorBody').getBoundingClientRect()
    const below = Math.min(modal.bottom, window.visualViewport?.height || innerHeight) - box.bottom
    const above = box.top - Math.max(0, modal.top)
    const up = below < 165 && above > below
    list.classList.toggle('above', up)
    list.style.maxHeight = Math.max(70, Math.min(210, (up ? above : below) - 10)) + 'px'
  }
  input.onfocus = () => show()
  input.onclick = () => {
    if (list.hidden) show()
  }
  input.oninput = () => show(input.value)
  input.onblur = () => close()
  toggle.onmousedown = (e: MouseEvent) => e.preventDefault()
  toggle.onclick = () => {
    if (!list.hidden) {
      close()
      return
    }
    input.focus({ preventScroll: true })
    show()
  }
  input.onkeydown = (e: KeyboardEvent) => {
    if (e.isComposing) return
    if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault()
      e.stopPropagation()
      close()
      return
    }
    if (e.key === 'Enter' && cursor >= 0) {
      e.preventDefault()
      choose(cursor)
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    if (list.hidden) show()
    if (!values.length) return
    if (cursor >= 0) list.children[cursor].setAttribute('aria-selected', 'false')
    cursor =
      e.key === 'ArrowDown' ? (cursor + 1) % values.length : cursor <= 0 ? values.length - 1 : cursor - 1
    const option = list.children[cursor]
    option.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', option.id)
    option.scrollIntoView({ block: 'nearest' })
  }
}
export function bindSuggestions() {
  document.querySelectorAll<HTMLInputElement>('.historyBox input').forEach(setupHistory)

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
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
    })
  }
}
