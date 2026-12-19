import { expect, it } from 'vitest'
import { matchesAvailability, setAvailability, useAvailability } from '../../src/client/stores/availability'
it('filters makeup and fragrances without altering the inventory', () => {
  const items = ['Eyeshadow', 'Fragrances'].flatMap((kind) => [
    { kind, setAside: true },
    { kind, setAside: false },
  ])
  for (const value of ['all', 'aside', 'available'] as const) {
    expect(items.filter((p) => matchesAvailability(p, value))).toEqual(
      items.filter((p) => value === 'all' || p.setAside === (value === 'aside')),
    )
  }
  expect(matchesAvailability({}, 'available')).toBe(true)
})
it('restores saved availability and clears legacy or unknown values', () => {
  for (const value of ['aside', '', 'available', 'unknown']) {
    setAvailability(value)
    expect(useAvailability.getState().value).toBe(value === 'aside' || value === 'available' ? value : 'all')
  }
})
