import { test, expect } from 'vitest'
import { itemSchema } from '../../src/shared/inventory'
import { colourTraits, assessPair, itemTraits, availableForStyling } from '../../src/engines/styling'
import { suitableOccasions, specificKeys } from '../../src/domain/style'
const base = {
  uid: 'b'.repeat(32),
  kind: 'Lip',
  brand: 'Test',
  place: 'Shelf',
  photos: [],
  shades: [{ uid: 'd'.repeat(32), n: 'Coral', c: '#ff8844', f: 'Matte' }],
}
test('optional and validated styling metadata', () => {
  const item = itemSchema.parse({ ...base, kind: 'Fragrances', shades: [] })
  expect(assessPair(item, item).reasons).toEqual([])
  expect(availableForStyling({ ...item, setAside: true })).toBe(false)
  for (const occasions of [['Dinner', 'Dinner'], ['Unknown']])
    expect(itemSchema.safeParse({ ...base, occasions }).success).toBe(false)
  expect(suitableOccasions('Formal', ['Travel'])).toEqual(['Travel'])
  expect(specificKeys('Shoes', 'Boots')).toContain('Shaft height')
  expect(specificKeys('Shoes', 'Flats')).not.toContain('Shaft height')
})
test('cross-collection signals respect overrides', () => {
  const lip = itemSchema.parse({
    ...base,
    occasions: ['Dinner'],
    aesthetics: ['Goth'],
    attributes: { 'Visual prominence': 'Statement' },
  })
  const dress = itemSchema.parse({
    ...base,
    uid: 'c'.repeat(32),
    collection: 'fashion',
    shades: [],
    kind: 'Dresses & one-pieces',
    format: 'Dress',
    size: '',
    material: '',
    seasons: ['Spring'],
    colours: ['#ff8800'],
    aesthetics: ['Goth'],
    attributes: { Formality: 'Cocktail', 'Visual prominence': 'Subtle', Temperature: 'Cool' },
  })
  expect(colourTraits('#ff8800').Temperature).toBe('Warm')
  expect(itemTraits(dress).Temperature).toBe('Cool')
  expect(assessPair(lip, dress).reasons).toEqual([
    'Shared aesthetic · Goth',
    'Shared occasion · Dinner',
    'Balanced accents',
  ])
})

test('the strongest shared aesthetic contributes proportionally, including existing checked styles', () => {
  const checked = itemSchema.parse({ ...base, aesthetics: ['Edgy', 'Fairytale'] })
  const mixed = itemSchema.parse({ ...checked, aestheticWeights: { Edgy: 0.1, Fairytale: 0.75 } })
  const plain = itemSchema.parse(base)
  expect(assessPair(checked, mixed).reasons).toContain('Shared aesthetic · Fairytale')
  expect(assessPair(checked, mixed).score - assessPair(checked, plain).score).toBeCloseTo(2.25)
  for (const aestheticWeights of [{ Edgy: 0 }, { Edgy: 1.1 }, { Coquette: 0.4 }]) {
    expect(itemSchema.safeParse({ ...checked, aestheticWeights }).success).toBe(false)
  }
})
