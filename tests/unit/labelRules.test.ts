import { test, expect } from 'vitest'
import { parseLabel, measurements } from '../../src/domain/label'
import { identifyBrand } from '../../src/domain/brands'
test('label measurements require units and exclude product codes', () => {
  expect(measurements('144 UNEXPECTED\n3CL001W\nA50ml\n50 g')).toEqual({ grams: 50 })
  expect(parseLabel('Eau de Parfum\nA50ml', false).volume).toBeUndefined()
  expect(parseLabel('Eau de Parfum\n7,5 ml', false).volume).toBe('7.5')
  expect(parseLabel('Lipstick\n50 grams', false).colourLabel).toBeUndefined()
})
test('conflicting corrections stay isolated by collection', () => {
  const items = ['A', 'B'].map((brand) => ({ brand, capture: { alias: '牌子' } }))
  expect(identifyBrand(['牌子'], 'Reported', items, false).brand).toBe('Reported')
  expect(
    identifyBrand(['牌子'], 'Reported', [items[0], { ...items[1], collection: 'fashion' }], false).brand,
  ).toBe('A')
})
