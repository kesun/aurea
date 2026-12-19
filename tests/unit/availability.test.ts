import { selectRows } from '../../src/client/features/collectionSelectors'
import { emptyFilters } from '../../src/client/stores/filters'
import type { Product } from '../../src/client/features/types'
import { expect, it } from 'vitest'
import { matchesAvailability, setAvailability, useAvailability } from '../../src/client/stores/availability'
it('filters makeup and fragrances without altering the inventory', () => {
  const base = { uid: 'a'.repeat(32), brand: 'Test', place: 'Drawer', photos: [] }
  const palette: Product = {
    ...base,
    kind: 'Eyeshadow',
    format: 'Palette',
    shades: [
      { uid: '1'.repeat(32), n: 'One', c: '#aa0000', f: 'Matte' },
      { uid: '2'.repeat(32), n: 'Two', c: '#bb1122', f: 'Gloss' },
    ],
  }
  const scent: Product = { ...base, kind: 'Fragrances', shades: [] }
  const items = [palette, scent, { ...palette, setAside: true }, { ...scent, setAside: true }]
  const before = structuredClone(items)
  const rows = (value: 'all' | 'aside' | 'available') =>
    selectRows(items, emptyFilters, value, false, false).rows.map((r) => r.i)
  expect(rows('all')).toEqual([0, 1, 2, 3])
  expect(rows('available')).toEqual([0, 1])
  expect(rows('aside')).toEqual([2, 3])
  const library = selectRows(items, { ...emptyFilters, finish: 'Gloss' }, 'aside', false, true)
  expect(library.rows.map((r) => [r.i, r.j, r.matches])).toEqual([[2, 1, [1]]])
  expect(items).toEqual(before)
  expect(matchesAvailability({}, 'available')).toBe(true)
})
it('restores saved availability and clears legacy or unknown values', () => {
  for (const value of ['aside', '', 'available', 'unknown']) {
    setAvailability(value)
    expect(useAvailability.getState().value).toBe(value === 'aside' || value === 'available' ? value : 'all')
  }
})
