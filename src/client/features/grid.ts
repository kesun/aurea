import { $, clearCrystal } from './controls.ts'
import type { ResultRow } from './types.ts'
import { cardDivider } from './hairstyles.ts'
import { cardHeading, cardDetails } from './cards.ts'
import { isClear, surfaceFinish, productTitle } from '../../domain/products.ts'
import { finishIcon } from './controls.ts'
import { art, updateGridPhoto } from './catalog.ts'
import { attrText } from './playground.ts'
import { isFashion } from './wardrobe.ts'
import { entry } from './sampling.ts'
import { session } from './session.ts'
import { reset } from './collection.ts'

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

// Product objects are replaced on edits. Keep their measurements only for the current layout.
const cardSizes = new WeakMap()

export function showProducts(rows: ResultRow[]) {
  const grid = $('grid')
  const info = ({ p, matches }: ResultRow) =>
    '<div class=info>' + cardDivider + '' + cardHeading(p) + cardDetails(p, matches) + '</div>'
  const content = (row: ResultRow) => {
    const { p, i, s, j, matches } = row
    if (isClear(p) && !p.cover)
      return (
        '<div class="art clearChip">' + clearCrystal + finishIcon(surfaceFinish(p)) + '</div>' + info(row)
      )
    return (
      '<div class="art" style="--c:' +
      (s?.c || 'transparent') +
      ';--bg:' +
      ['#f6dee6', '#fae7dc', '#ece1ef', '#f4e8de'][i % 4] +
      '">' +
      art(p, j, matches) +
      '</div>' +
      info(row)
    )
  }
  if (
    rows.length < 24 ||
    typeof IntersectionObserver === 'undefined' ||
    typeof ResizeObserver === 'undefined'
  ) {
    grid.innerHTML = rows
      .map((row, r) => '<button class=card data-row="' + r + '">' + content(row) + '</button>')
      .join('')
    return
  }
  // Keep native focus, scrolling and grid placement even when a card's contents are offscreen.
  grid.innerHTML = rows
    .map(
      ({ p }, r) =>
        '<button class=card data-row="' +
        r +
        '" aria-label="' +
        attrText(
          [p.brand, isFashion(p) ? p.setName : p.series, productTitle(p), p.colourLabel]
            .filter(Boolean)
            .join(' · '),
        ) +
        '"></button>',
    )
    .join('')
  const cards = Array.from(grid.children) as HTMLElement[]
  const mounted = new Set()
  function mount(card: HTMLElement) {
    if (mounted.has(card)) {
      const img = card.querySelector('img[data-original]')
      if (img) updateGridPhoto(img as HTMLImageElement)
      return
    }
    card.innerHTML = content(rows[Number(card.dataset.row)])
    card.removeAttribute('aria-label')
    mounted.add(card)
  }
  const labels = cards.map((card) => card.getAttribute('aria-label'))
  function release(card: HTMLElement) {
    if (!mounted.delete(card)) return
    card.setAttribute('aria-label', labels[Number(card.dataset.row)]!)
    card.replaceChildren()
  }
  let observer: IntersectionObserver | undefined, width: number
  function layout() {
    observer?.disconnect()
    width = grid.clientWidth
    const compact = grid.classList.contains('gallery')
    // Cache each card's own minimum height, never its stretched row height.
    // CSS can then regroup cards after sorting without leaving gaps or clipping text.
    const pending: {
      card: HTMLElement
      row: ResultRow
      saved: { heights: Map<number, string> }
      height?: string
    }[] = []
    const layoutKey = [width, innerWidth, document.fonts?.status].join('/')
    cards.forEach((card, i) => {
      card.style.minHeight = ''
      if (compact) return
      const row = rows[i]
      // Match labels and swatches take the same space for equal match counts.
      let saved = cardSizes.get(row.p)
      if (saved?.layout !== layoutKey) {
        saved = { layout: layoutKey, heights: new Map() }
        cardSizes.set(row.p, saved)
      }
      const height = saved.heights.get(row.matches.length)
      if (height) {
        card.style.minHeight = height
        return
      }
      card.style.alignSelf = 'start'
      if (!mounted.has(card)) card.innerHTML = '<div class=art></div>' + info(row)
      pending.push({ card, row, saved })
    })
    // Batch layout reads before removing the temporary measuring content.
    for (const entry of pending) entry.height = entry.card.getBoundingClientRect().height + 'px'
    for (const { card, row, saved, height } of pending) {
      saved.heights.set(row.matches.length, height!)
      card.style.alignSelf = ''
      card.style.minHeight = height!
      if (!mounted.has(card)) card.replaceChildren()
    }
    observer = new IntersectionObserver(
      (entries, current) => {
        if (current !== observer) return
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) mount(target as HTMLElement)
          else release(target as HTMLElement)
        }
      },
      { rootMargin: Math.max(550, Math.round(innerHeight * 0.85)) + 'px 0px' },
    )
    cards.forEach((card) => observer!.observe(card))
  }
  const resize = new ResizeObserver(() => {
    if (grid.clientWidth && grid.clientWidth !== width) layout()
  })
  resize.observe(grid)
  session.productWindow = {
    layout,
    dispose() {
      resize.disconnect()
      observer?.disconnect()
      observer = undefined
    },
  }
  layout()
  if (document.fonts?.status === 'loading')
    document.fonts.ready.then(() => {
      if (session.productWindow?.layout === layout && !grid.classList.contains('gallery')) layout()
    })
}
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
