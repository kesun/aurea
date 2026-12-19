import { selectRows, filterKey } from './collectionSelectors.ts'
import { present, useResults } from '../stores/results.ts'
import { session } from './session.ts'
import { endSelection, paintSelection, selectedItems } from './bulk.ts'
import { $ } from './controls.ts'
import { inCollection } from './summary.ts'
import { showHairList } from './hairstyles.ts'
import { renderPlayground } from './choices.ts'
import { useFilters, emptyFilters } from '../stores/filters.ts'
import { useAvailability, setAvailability } from '../stores/availability.ts'

import { suggestions } from './suggestions.ts'
import { setsFor, wardrobeShape, showSet } from './wardrobe.ts'
import { sortResults, currentSort } from './ordering.ts'
import { syncGallery } from './gallery.ts'
import { shadeLibrary } from './shadeLibrary.ts'
import { cardLabels } from './cards.ts'
import { isFashion } from './wardrobe.ts'
import { galleryViews } from './grid.ts'
import { edit } from './editor.ts'

export function render() {
  if (session.selecting && (session.hubbyMode || session.items !== session.batchLibrary)) endSelection()
  $('batchBar').hidden = !session.selecting
  $('galleryToggle').hidden = session.selecting
  $('selectItems').hidden =
    session.selecting ||
    session.hubbyMode ||
    session.mode ||
    session.playing ||
    !session.items.some(inCollection)
  if (session.hairView) return showHairList()
  if (session.playing) return renderPlayground()
  const list = session.items.filter(inCollection)
  const f = useFilters.getState()
  if (session.fashion) session.wardrobeSets = setsFor(list)
  const valid = (value: string, field: string, brand = '') =>
    value && suggestions(field, brand, list).some((option) => filterKey(option) === value) ? value : ''
  const brand = valid(f.brandFilter, 'brand')
  const series = session.fashion ? '' : valid(f.seriesFilter, 'series', brand)
  const place = valid(f.placeFilter, 'place')
  const category = session.mode && f.category === 'Fragrances' ? '' : f.category
  const scentOnly = category === 'Fragrances'
  const setFilter =
    session.fashion && (['sets', 'solo'].includes(f.setFilter) || session.wardrobeSets.has(f.setFilter))
      ? f.setFilter
      : ''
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
  const { query, aestheticFilter: aesthetic, wearFilter: wear, seasonFilter, scentFilter, finish } = filters
  const q = query.trim()
  const availability = useAvailability.getState().value
  const { rows, totals } = selectRows(list, filters, availability, session.fashion, session.mode)
  useFilters.setState({ ...filters, totals })
  const activeCount = [
    q,
    brand,
    series,
    place,
    aesthetic,
    wear,
    availability !== 'all',
    setFilter,
    session.fashion && seasonFilter,
    scentFilter,
    category,
    finish,
    session.family || session.target,
  ].filter(Boolean).length
  $('activeFilters').textContent =
    session.family || session.target
      ? (session.family || 'Custom') + (activeCount > 1 ? ' +' + (activeCount - 1) : '')
      : activeCount
        ? activeCount + ' active'
        : ''
  $('clearFilters').hidden = !$('filterPanel').hidden || !activeCount

  sortResults(rows, currentSort())
  const productCount = session.mode ? new Set(rows.map((row) => row.i)).size : rows.length
  const shadeCount = session.mode
    ? rows.length
    : rows.reduce((n, row) => n + (row.matches.length || row.p.shades.length), 0)
  const products = productCount + (session.fashion ? ' item' : ' product') + (productCount === 1 ? '' : 's')
  const shades = shadeCount + (shadeCount === 1 ? ' shade' : ' shades')
  $('count').textContent = !activeCount
    ? ''
    : (session.mode
        ? shades + ' across ' + products
        : !shadeCount
          ? products
          : products + ' \u00b7 ' + shades) + (session.target ? ' near ' + session.target : '')
  syncGallery()

  if (session.fashion && !list.length && session.revision >= 0) {
    present('grid', {
      kind: 'empty',
      art: wardrobeShape('Clothing'),
      message: session.hubbyMode
        ? 'No fashion items yet.'
        : 'Tap + to add clothing, shoes, bags, jewellery or accessories.',
    })
  } else if (!rows.length) {
    present('grid', {
      kind: 'empty',
      message:
        list.length && session.family
          ? 'No ' + session.family.toLowerCase() + ' shades found with these filters.'
          : list.length && session.target
            ? 'No close shades found. Try another colour.'
            : list.length
              ? 'No matches. Try changing your filters.'
              : 'Add your first product to start your library.',
    })
  } else if (session.mode) present('grid', { kind: 'shades', groups: shadeLibrary(rows) })
  else {
    useResults.setState({
      compact: session.selecting || galleryViews[session.fashion ? 2 : 0],
      selected: session.selecting ? new Set(selectedItems) : null,
    })
    present('grid', {
      kind: 'products',
      cards: rows.map((row) => {
        const p = row.p
        const fashion = isFashion(p)
        const set = session.wardrobeSets.get(p.setId || '')
        const labels = cardLabels(p)
        return {
          row,
          labels,
          fashion,
          shape: fashion ? wardrobeShape(p.kind) : '',
          set: set ? { name: set.name, count: set.pieces.length } : undefined,
          label: [p.brand, fashion ? p.setName : p.series, labels.heading, p.colourLabel]
            .filter(Boolean)
            .join(' · '),
        }
      }),
    })
  }
  if (session.selecting) {
    session.batchRows = rows
    paintSelection()
  }
  $('grid').onkeydown = (e) => {
    if ((e.target as HTMLElement).matches('.setBadge') && ['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      ;(e.target as HTMLElement).click()
    }
  }
  $('grid').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button')
    if (b) {
      const { p, j, matches } = rows[Number(b.dataset.row)]
      if (session.selecting) {
        if (selectedItems.has(p)) selectedItems.delete(p)
        else selectedItems.add(p)
        paintSelection()
        return
      }
      if (session.fashion && (e.target as HTMLElement).closest<HTMLElement>('.setBadge')) showSet(p)
      else edit(p, j, matches)
      return
    }
  }
}

export function reset() {
  useFilters.setState(emptyFilters)
  setAvailability('all')
  render()
}
