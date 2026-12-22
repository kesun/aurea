import { suitableOccasions } from '../../domain/style.ts'
import { itemTraits } from '../../engines/styling.ts'
import type { Product, ResultRow } from './types.ts'
import type { Shade } from '../../shared/inventory.ts'
import type { Criteria } from '../stores/filters.ts'
import { matchesAvailability, type Availability } from '../stores/availability.ts'
import { lab, colourFamily, distance, matchLimit } from '../../engines/colour.ts'
import {
  browPans,
  falseLashes,
  isClear,
  surfaceFinish,
  scentFamilies,
  usesPans,
} from '../../domain/products.ts'
export const filterKey = (value: unknown) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
export const seasons = ['All year', 'Spring', 'Summer', 'Autumn', 'Winter']

export const quarters = seasons.slice(1)

export function wornIn(p: Product) {
  return p.seasons ?? []
}

export function seasonLabel(p: Product) {
  const values = wornIn(p)
  return values.length === 4 ? 'All year' : values.join(', ')
}

export function displayShade(p: Product, s: Shade, j: number) {
  if (browPans(p.kind, p.format)) return 'Pan ' + (j + 1)
  if (usesPans(p.kind, p.format)) return s.n || 'Pan ' + (j + 1)
  if (p.shades.length === 1) return s.f === 'Unknown' ? 'Shade' : s.f
  return 'Shade ' + (j + 1)
}
export function selectRows(
  list: Product[],
  filters: Criteria,
  availability: Availability,
  fashion: boolean,
  mode: boolean,
) {
  const {
    family,
    target,
    category,
    finish,
    seasonFilter,
    scentFilter,
    brandFilter: brand,
    seriesFilter: series,
    placeFilter: place,
    aestheticFilter: aesthetic,
    wearFilter: wear,
    setFilter,
  } = filters
  const query = filters.query.trim().toLowerCase()
  const scentOnly = category === 'Fragrances'
  const totals = new Map<string, number>()
  const rows: ResultRow[] = []
  const reference = target ? lab(target) : null
  list.forEach((p, i) => {
    if (aesthetic && !p.aesthetics?.includes(aesthetic)) return
    if (fashion && wear && (p.wearState || 'Available') !== wear) return
    if (!fashion && !matchesAvailability(p, availability)) return
    if (place && filterKey(p.place) !== place) return
    if ((brand && filterKey(p.brand) !== brand) || (series && filterKey(p.series) !== series)) return
    if (category && p.kind !== category) return
    const q =
      query &&
      [
        ...(p.aesthetics ?? []),
        ...suitableOccasions(p.attributes?.Formality, p.occasions),
        ...Object.values(itemTraits(p)),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
        ? ''
        : query
    if (fashion) {
      if (
        setFilter &&
        (setFilter === 'sets' ? !p.setId : setFilter === 'solo' ? !!p.setId : p.setId !== setFilter)
      )
        return
      const season = seasonFilter
      if (seasonFilter && (season === 'All year' ? wornIn(p).length !== 4 : !wornIn(p).includes(season)))
        return
      if (!q) {
        rows.push({ p, i, j: -1, d: 0, matches: [] })
        return
      }
      const terms = [
        p.kind,
        p.name,
        p.brand,
        p.setName,
        p.place,
        p.attributes?.Decoration,
        p.format,
        ...wornIn(p),
        seasonLabel(p),
        p.colourLabel,
        p.size,
        p.material,
        ...(p.colours || []).map((c) => colourFamily(c)),
      ]
      if (terms.join(' ').toLowerCase().includes(q)) rows.push({ p, i, j: -1, d: 0, matches: [] })
      return
    }
    if (isClear(p) || (p.kind === falseLashes && !p.shades.length)) {
      if (mode || family || target || (finish && (surfaceFinish(p) || 'Unknown') !== finish)) return
      if (
        [
          isClear(p) ? 'clear colourless colorless translucent' : 'false lashes',
          surfaceFinish(p),
          p.kind,
          p.name,
          p.brand,
          p.series,
          p.place,
          p.format,
          p.detail,
          p.lashPlacement,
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
      if (mode || family || target || finish) return
      if (scentOnly && scentFilter && !scentFamilies(p).includes(scentFilter)) return
      const terms = [
        p.kind,
        p.name,
        p.brand,
        p.series,
        p.place,
        p.format,
        p.detail,
        p.lashPlacement,
        p.format === 'Eau de Parfum' ? 'EDP' : p.format === 'Eau de Toilette' ? 'EDT' : '',
        p.volume && p.volume + ' ml',
        p.topNotes,
        p.heartNotes,
        p.baseNotes,
      ]
      if (terms.join(' ').toLowerCase().includes(q)) rows.push({ p, i, j: -1, d: 0, matches: [] })
      return
    }
    if (!mode && !family && !target && !q && !finish && p.shades.length) {
      rows.push({ p, i, s: p.shades[0], j: 0, d: 0, matches: [] })
      return
    }
    let hits = p.shades
      .map((s, j) => ({ p, i, s, j, d: distance(s.c, reference) }))
      .filter(
        ({ s, j }) =>
          (!finish || s.f === finish) &&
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
              p.lashPlacement,
              p.colourLabel,
              p.series,
              mode ? colourFamily(s.c) : '',
            ]
              .join(' ')
              .toLowerCase()
              .includes(q)),
      )
    if (mode)
      for (const { s } of hits) {
        const key = colourFamily(s.c)
        totals.set(key, (totals.get(key) || 0) + 1)
      }
    hits = hits
      .filter(({ s, d }) => (!family || colourFamily(s.c) === family) && d <= matchLimit)
      .sort((a, b) => a.d - b.d)
    if (!hits.length) return
    const matches =
      family || target || finish || (q && hits.length < p.shades.length) ? hits.map((h) => h.j) : []
    if (mode) rows.push(...hits.map((hit) => ({ ...hit, matches })))
    else rows.push({ ...hits[0], matches })
  })
  return { rows, totals }
}
