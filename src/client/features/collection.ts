import { useAvailability, setAvailability, matchesAvailability } from '../stores/availability.ts'
import { present } from '../stores/results.ts'
import { session } from './session.ts'
import { endSelection, paintSelection, selectedItems } from './bulk.ts'
import { $ } from './controls.ts'
import { inCollection, openArchive, drawArchive } from './summary.ts'
import { showHairList } from './hairstyles.ts'
import { renderPlayground } from './choices.ts'
import { lab, colourFamily, distance, matchLimit, rgb, families } from '../../engines/colour.ts'
import type { ResultRow } from './types.ts'
import { filterOptions, filterKey } from './catalog.ts'
import { suggestions } from './suggestions.ts'
import { setsFor, setOptions, wornIn, seasonLabel, wardrobeCard, showSet } from './wardrobe.ts'
import { isClear, surfaceFinish, scentFamilies, usesPans } from '../../domain/products.ts'
import { displayShade } from './editorOptions.ts'
import { sortResults, currentSort } from './ordering.ts'
import { syncGallery } from './gallery.ts'
import { shadeLibrary } from './shadeLibrary.ts'
import { showProducts } from './grid.ts'
import { edit } from './editor.ts'
import { navigate } from './navigation.ts'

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
  session.productWindow?.dispose()
  session.productWindow = null
  $('beautyTab').setAttribute('aria-pressed', String(!session.fashion))
  $('fashionTab').setAttribute('aria-pressed', String(session.fashion))
  $('beautyNav').hidden = session.fashion
  const currentView = session.playing ? 'playground' : session.mode ? 'library' : 'collection'
  const views = ['collection', 'library', 'playground']
  views.forEach((id, i) => {
    $(id).setAttribute('aria-current', !session.fashion && id === currentView ? 'page' : 'false')
    $(id).setAttribute('data-side', ['centre', 'next', 'prev'][(i - views.indexOf(currentView) + 3) % 3])
  })
  $('viewGlyph').setAttribute('href', '#' + currentView + 'Icon')
  $('wardrobeNav').hidden = !session.fashion
  $('wardrobeHome').setAttribute('aria-pressed', String(!session.hairView))
  $('hairHome').setAttribute('aria-pressed', String(session.hairView))
  $('hairRoom').hidden = !session.hairView
  $('browse').hidden = session.playing || session.hairView
  if (session.hairView) {
    $('studio').hidden = true
    $('summary').innerHTML = ''
    $('title').textContent = 'Hairstyles'
    showHairList()
    return
  }
  $('studio').hidden = !session.playing
  $('playground').className = session.playing ? 'active' : ''
  if (session.playing) {
    $('collection').className = $('library').className = ''
    renderPlayground()
    return
  }
  const reference = session.target ? lab(session.target) : null
  const totals = new Map()
  let list = session.items.filter(inCollection),
    rows: ResultRow[] = [],
    q = $('query').value.trim().toLowerCase()
  const brand = filterOptions('brandFilter', 'All brands', suggestions('brand', '', list))
  const place = filterOptions('placeFilter', 'All locations', suggestions('place', '', list))
  if (session.fashion) session.wardrobeSets = setsFor(list)
  const setFilter = session.fashion ? setOptions($('setFilter'), session.wardrobeSets, true) : ''
  const series = session.fashion
    ? ''
    : filterOptions('seriesFilter', 'All series', suggestions('series', brand, list))
  const scentOnly = !session.mode && $('category').value === 'Fragrances'
  if (session.mode && $('category').value === 'Fragrances') $('category').selectedIndex = 0
  const scentOption = Array.from($('category').options || []).find((o) => o.value === 'Fragrances')
  if (scentOption) scentOption.hidden = session.mode
  $('seasonFilter').hidden = !session.fashion
  $('availabilityFilter').hidden = session.fashion
  $('wearFilter').hidden = !session.fashion
  const aesthetic = $('aestheticFilter').value,
    wear = session.fashion && $('wearFilter').value
  const availability = useAvailability.getState().value
  $('finish').hidden = $('tones').hidden = scentOnly || session.fashion
  $('scentFilter').hidden = !scentOnly
  if (scentOnly) {
    session.family = ''
    session.target = ''
    $('finish').selectedIndex = 0
  } else $('scentFilter').selectedIndex = 0
  const activeCount = [
    q,
    brand,
    series,
    place,
    aesthetic,
    wear,
    availability !== 'all',
    setFilter,
    session.fashion && $('seasonFilter').selectedIndex,
    $('scentFilter').selectedIndex,
    $('category').selectedIndex,
    $('finish').selectedIndex,
    session.family || session.target,
  ].filter(Boolean).length
  $('activeFilters').textContent =
    session.family || session.target
      ? (session.family || 'Custom') + (activeCount > 1 ? ' +' + (activeCount - 1) : '')
      : activeCount
        ? activeCount + ' active'
        : ''
  $('clearFilters').hidden = !$('filterPanel').hidden || !activeCount
  $('collection').className = session.mode || session.fashion ? '' : 'active'
  $('library').className = session.mode ? 'active' : ''
  $('title').textContent = session.fashion ? 'My wardrobe' : session.mode ? 'Shade library' : 'My collection'

  list.forEach((p, i) => {
    if (aesthetic && !p.aesthetics?.includes(aesthetic)) return
    if (wear && (p.wearState || 'Available') !== wear) return
    if (!matchesAvailability(p, availability)) return
    if (place && filterKey(p.place) !== place) return
    if ((brand && filterKey(p.brand) !== brand) || (series && filterKey(p.series) !== series)) return
    if ($('category').selectedIndex && p.kind !== $('category').value) return
    if (session.fashion) {
      if (
        setFilter &&
        (setFilter === 'sets' ? !p.setId : setFilter === 'solo' ? !!p.setId : p.setId !== setFilter)
      )
        return
      const season = $('seasonFilter').value
      if (
        $('seasonFilter').selectedIndex &&
        (season === 'All year' ? wornIn(p).length !== 4 : !wornIn(p).includes(season))
      )
        return
      const terms = [
        p.kind,
        p.name,
        p.brand,
        p.setName,
        p.place,
        p.format,
        ...wornIn(p),
        seasonLabel(p),
        p.colourLabel,
        p.size,
        p.material,
        ...(p.aesthetics || []),
        ...Object.values(p.attributes || {}),
        ...(p.colours || []).map((c) => colourFamily(c)),
      ]
      if (terms.join(' ').toLowerCase().includes(q)) rows.push({ p, i, j: -1, d: 0, matches: [] })
      return
    }
    if (isClear(p)) {
      if (
        session.mode ||
        session.family ||
        session.target ||
        ($('finish').selectedIndex && (surfaceFinish(p) || 'Unknown') !== $('finish').value)
      )
        return
      if (
        [
          'clear colourless colorless translucent',
          surfaceFinish(p),
          p.kind,
          p.name,
          p.brand,
          p.series,
          p.place,
          p.format,
          p.detail,
          p.colourLabel,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
        rows.push({ p, i, j: -1, d: 0, matches: [] })
      return
    }
    if (p.kind === 'Fragrances') {
      if (session.mode || session.family || session.target || $('finish').selectedIndex) return
      if (scentOnly && $('scentFilter').selectedIndex && !scentFamilies(p).includes($('scentFilter').value))
        return
      const terms = [
        p.kind,
        p.name,
        p.brand,
        p.series,
        p.place,
        p.format,
        p.detail,
        p.format === 'Eau de Parfum' ? 'EDP' : p.format === 'Eau de Toilette' ? 'EDT' : '',
        p.volume && p.volume + ' ml',
        p.topNotes,
        p.heartNotes,
        p.baseNotes,
      ]
      if (terms.join(' ').toLowerCase().includes(q)) rows.push({ p, i, j: -1, d: 0, matches: [] })
      return
    }
    if (
      !session.mode &&
      !session.family &&
      !session.target &&
      !q &&
      !$('finish').selectedIndex &&
      p.shades.length
    ) {
      rows.push({ p, i, s: p.shades[0], j: 0, d: 0, matches: [] })
      return
    }
    let hits = p.shades
      .map((s, j) => ({ p, i, s, j, d: distance(s.c, reference) }))
      .filter(
        ({ s, j }) =>
          (!$('finish').selectedIndex || s.f === $('finish').value) &&
          (!q ||
            [
              p.name,
              p.brand,
              p.place,
              usesPans(p.kind, p.format) ? displayShade(p, s, j) : undefined,
              s.f,
              p.kind,
              p.format,
              p.detail,
              p.colourLabel,
              p.series,
              session.mode ? colourFamily(s.c) : '',
            ]
              .join(' ')
              .toLowerCase()
              .includes(q)),
      )
    if (session.mode)
      for (const { s } of hits) {
        const key = colourFamily(s.c)
        totals.set(key, (totals.get(key) || 0) + 1)
      }
    hits = hits
      .filter(({ s, d }) => (!session.family || colourFamily(s.c) === session.family) && d <= matchLimit)
      .sort((a, b) => a.d - b.d)
    if (!hits.length) return
    const matches =
      session.family || session.target || $('finish').selectedIndex || (q && hits.length < p.shades.length)
        ? hits.map((h) => h.j)
        : []
    if (session.mode) rows.push(...hits.map((hit) => ({ ...hit, matches })))
    else rows.push({ ...hits[0], matches })
  })
  sortResults(rows, currentSort())
  const brandCount = new Set(list.map((p) => filterKey(p.brand)).filter(Boolean)).size
  const totalShades = list.reduce((n, p) => n + p.shades.length, 0)
  $('collectionStats').setAttribute(
    'aria-label',
    'Open collection summary, ' + list.length + (session.fashion ? ' fashion items' : ' beauty products'),
  )
  present('collectionStats', [
    [brandCount, 'brand'],
    [list.length, session.fashion ? 'item' : 'product'],
    session.fashion ? [new Set(list.map((p) => p.kind)).size, 'category'] : [totalShades, 'shade'],
  ])
  const productCount = session.mode ? new Set(rows.map((row) => row.i)).size : rows.length
  const shadeCount = session.mode
    ? rows.length
    : rows.reduce((n, row) => n + (row.matches.length || row.p.shades.length), 0)
  const products = productCount + (session.fashion ? ' item' : ' product') + (productCount === 1 ? '' : 's')
  const shades = shadeCount + (shadeCount === 1 ? ' shade' : ' shades')
  $('summary').innerHTML = ''
  $('count').textContent = !activeCount
    ? ''
    : (session.mode
        ? shades + ' across ' + products
        : !shadeCount
          ? products
          : products + ' \u00b7 ' + shades) + (session.target ? ' near ' + session.target : '')
  if (!session.fashion && !session.mode) {
    const count = session.items.filter((p) => p.archivedAt).length
    if (count) {
      $('summary').innerHTML =
        '<button id=archiveOpen type=button aria-haspopup=dialog>Used up archive (' + count + ')</button>'
      $('archiveOpen').onclick = openArchive
    }
  }
  if ($('usedArchive').open) drawArchive()
  syncGallery()

  if (session.fashion && !list.length && session.revision >= 0) {
    present('grid', {
      kind: 'empty',
      art: wardrobeCard('Clothing'),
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
  else showProducts(rows)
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
  document.querySelectorAll<HTMLButtonElement>('.family').forEach((b) => {
    const key = b.dataset.family!,
      n = totals.get(key) || 0
    b.setAttribute('aria-pressed', String(session.family === key))
    const count = b.querySelector('.total')!
    count.textContent = session.mode ? String(n) : ''
    count.classList.toggle('wide', n >= 100)
    b.setAttribute('aria-label', session.mode ? key + ', ' + n + (n === 1 ? ' shade' : ' shades') : key)
    b.disabled = session.mode && !n && session.family !== key
  })
}

export function reset() {
  $('aestheticFilter').value = $('wearFilter').value = ''
  setAvailability('all')
  $('setFilter').value = ''
  $('seasonFilter').selectedIndex = 0
  session.family = ''
  $('brandFilter').value = $('seriesFilter').value = $('placeFilter').value = ''
  session.target = ''
  $('query').value = ''
  $('category').selectedIndex = $('finish').selectedIndex = $('scentFilter').selectedIndex = 0
  render()
}

function countInk(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return light > 0.179 ? '#000' : '#fff'
}
export function bindCollection(signal: AbortSignal) {
  // One delegated listener also covers cards replaced by filters or live updates.
  if (typeof matchMedia === 'function') {
    const glowMedia = matchMedia(
      '(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)',
    )
    const glow = $('opalGlow')
    const dimGlow = () => glow.classList.remove('visible')
    window.addEventListener(
      'pointermove',
      (e) => {
        if (
          !glowMedia.matches ||
          e.pointerType !== 'mouse' ||
          (e.target as HTMLElement).closest<HTMLElement>('dialog')
        )
          return dimGlow()
        glow.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'
        glow.classList.add('visible')
      },
      { signal },
    )
    window.addEventListener(
      'pointerout',
      (e) => {
        if (!e.relatedTarget) dimGlow()
      },
      { signal },
    )
    window.addEventListener('blur', dimGlow, { signal })
    glowMedia.addEventListener('change', dimGlow, { signal })
    const grid = $('grid')
    let litCard: HTMLElement | null = null
    function dimCard() {
      litCard?.classList.remove('lit')
      litCard = null
    }
    grid.onpointermove = (e) => {
      if (e.pointerType !== 'mouse' || !glowMedia.matches) return
      const card = (e.target as HTMLElement).closest<HTMLElement>('.card, #grid:not(.compact) .shadeTile')
      if (card !== litCard) dimCard()
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--glow-x', e.clientX - rect.left - card.clientLeft + 'px')
      card.style.setProperty('--glow-y', e.clientY - rect.top - card.clientTop + 'px')
      if (!litCard) {
        litCard = card
        card.classList.add('lit')
      }
    }
    grid.onpointerleave = grid.onpointercancel = dimCard
    grid.addEventListener('click', dimCard, { signal })
    const hairGrid = $('hairGrid')
    hairGrid.onpointermove = grid.onpointermove
    hairGrid.onpointerleave = hairGrid.onpointercancel = dimCard
    hairGrid.addEventListener('click', dimCard, { signal })
    window.addEventListener('blur', dimCard, { signal })
    glowMedia.addEventListener('change', dimCard, { signal })
  }

  $('tones').innerHTML =
    '<small>Find a shade</small><div id=families>' +
    Object.entries(families)
      .map(
        ([name, c]) =>
          '<button class=family data-family="' +
          name +
          '" aria-pressed="false" title="' +
          name +
          '" aria-label="' +
          name +
          '"><span class=dot style="--c:' +
          c +
          ';--ink:' +
          countInk(c) +
          '"><span class=total aria-hidden=true></span></span></button>',
      )
      .join('') +
    '</div><label class=customPicker style="display:flex;align-items:center;flex:none;--picked:#ac5272"><input type=color aria-label="Custom colour" title="Custom colour" id=custom value="#ac5272"></label>'

  $('tones').onclick = (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-family]')
    if (!button) return
    const name = button.dataset.family!
    session.family = session.family === name ? '' : name
    session.target = ''
    render()
  }

  $('custom').oninput = (e) => {
    session.family = ''
    session.target = (e.target as HTMLInputElement).value
    ;(e.target as HTMLInputElement).parentElement?.style.setProperty('--picked', session.target)
    render()
  }

  $('collection').onclick = () => navigate(false)

  $('library').onclick = () => navigate(false, true)

  $('beautyTab').onclick = () => {
    if (session.fashion)
      navigate(false, session.beautyView === 'library', session.beautyView === 'playground')
  }

  $('fashionTab').onclick = () => {
    if (!session.fashion) navigate(true)
  }

  for (let id of ['query', 'finish', 'category', 'scentFilter', 'seasonFilter', 'setFilter'])
    $(id).oninput = render

  $('reset').onclick = reset
}
