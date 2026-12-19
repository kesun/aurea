import { test, expect } from 'vitest'
import { selectRows } from '../../src/client/features/collectionSelectors'
import { emptyFilters } from '../../src/client/stores/filters'
import { shadeLibrary } from '../../src/client/features/shadeLibrary'
import { cardLabels } from '../../src/client/features/cards'
import { playSources } from '../../src/client/features/playground'
import { photoFor } from '../../src/client/features/lookPhotos'
const palette = {
  photos: [],
  brand: 'Muse',
  place: 'Drawer 1',
  name: 'Gloss',
  kind: 'Eyeshadow',
  series: 'Spring Bloom',
  colourLabel: '012 Rosewood',
  shades: ['#ff0000', '#c95e5e', '#ec0000'].map((c, i) => ({ n: 'Pan ' + i, f: i ? 'Matte' : 'Shimmer', c })),
}
function rows(items, filters = {}, fashion = false, library = false) {
  return selectRows(items, { ...emptyFilters, ...filters }, 'all', fashion, library).rows
}
test('brand, series, location and finish narrow products and preserve pan identity', () => {
  const items = [palette, { ...palette, brand: 'Other', series: 'Autumn', place: 'Drawer 2' }]
  expect(
    rows(items, { brandFilter: 'muse', seriesFilter: 'spring bloom', placeFilter: 'drawer 1', query: '012' }),
  ).toHaveLength(1)
  expect(rows(items, { brandFilter: 'other', seriesFilter: 'spring bloom' })).toHaveLength(0)
  expect(rows(items, { query: 'autumn' }).map((r) => r.p)).toEqual([items[1]])
  expect(rows(items, { query: 'missing' })).toHaveLength(0)
  const matches = rows(items, { finish: 'Matte', query: 'spring' }, false, true)
  expect(matches.map((r) => r.j)).toEqual([1, 2])
  const all = rows([palette], {}, false, true)
  expect(shadeLibrary(all, '', '', '')[0].tiles.map((t) => t.index)).toEqual([0, 2, 1])
})
test('fragrance note search and exclusion from shade library', () => {
  const bottle = {
    ...palette,
    kind: 'Fragrances',
    name: 'Garden',
    heartNotes: 'Peony',
    detail: 'Floral',
    volume: '30',
    remaining: '0',
    shades: [],
  }
  expect(rows([bottle], { query: 'peony' })).toHaveLength(1)
  expect(rows([bottle], {}, false, true)).toHaveLength(0)
  expect(cardLabels(bottle).title).toContain('Floral')
})
test('set membership, overlapping seasons, material and wear state', () => {
  const bag = {
    ...palette,
    collection: 'fashion',
    kind: 'Bags',
    material: 'Silk',
    setId: 'a',
    setName: 'Meadow',
    seasons: ['Spring', 'Summer'],
    shades: [],
  }
  const items = [bag, { ...bag, setId: undefined, seasons: ['Winter'], wearState: 'In laundry' }]
  expect(
    rows(items, { setFilter: 'sets', seasonFilter: 'Summer', query: 'silk' }, true).map((r) => r.p),
  ).toEqual([bag])
  expect(rows(items, { setFilter: 'solo', wearFilter: 'In laundry' }, true).map((r) => r.p)).toEqual([
    items[1],
  ])
  expect(rows(items, { setFilter: 'a', seasonFilter: 'Winter' }, true)).toHaveLength(0)
})
test('Playground photos follow interior tiers, exterior fallback, and identical archived copies', () => {
  const photos = new Map()
  const item = {
    ...palette,
    uid: 'a',
    photos: ['case', 'one', 'two'].map((v, i) => ({ position: i - 1, src: '/photo/' + v })),
    shades: palette.shades.map((s, tier) => ({ ...s, tier, uid: String(tier) })),
  }
  const [a, b] = playSources([item, { ...item, uid: 'b' }], photos)
  expect(a.key).not.toBe(b.key)
  expect(a.shades.map((x) => photoFor(x, photos).photo.src)).toEqual([
    '/photo/one',
    '/photo/two',
    '/photo/case',
  ])
  expect(
    playSources([
      { ...item, archivedAt: 1000 },
      { ...item, uid: 'b', name: 'renamed' },
    ])[0].key,
  ).toBe(b.key)
  const [single] = playSources([{ ...item, shades: item.shades.slice(0, 1) }], photos)
  expect(photoFor(single.shades[0], photos).photo.src).toBe('/photo/case')
})
