import { test, expect } from 'vitest'
import { captureDraft } from '../../src/domain/capture'
import type { Item } from '../../src/shared/inventory'
function capture(raw: string, model: object, items: Item[] = []) {
  return captureDraft(
    'ORIGINAL TEXT\n' + raw + '\nENGLISH TRANSLATION\nChannel\nFINAL JSON\n' + JSON.stringify(model),
    '/photo/' + 'a'.repeat(64),
    'b'.repeat(64),
    items,
  )
}
test('recovers a split Chanel shade without treating address numbers as measurements', () => {
  const p = capture('ROUGE COCO BLOOM\n144\nUNEXPECTED\nMADE IN FRANCE\nCHANEL\n57\n92200 NEUILLY\n02', {
    category: 'beauty',
    brand: 'Chanel',
    series: 'Unexpected',
    product_name: 'Rouge Coco Bloom',
    product_type: 'Lipstick',
    volume_in_millilitres: 144,
  })
  expect(p).toMatchObject({ kind: 'Lip', format: 'Lipstick', series: '', colourLabel: '144 Unexpected' })
  expect(p?.capture?.ml).toBeUndefined()
})
test('uses the Chinese label when the brand key is missing and ignores a lot number', () => {
  const p = capture(
    '花知晓\n小天使系列\nHower Knows\n水凝保湿妆前霜\nDewy Hydrating Primer\n净含量：50g\n3CL001W\n2ũ261224',
    {
      product_name: 'Dewy Hydrating Primer',
      product_type: 'makeup',
      series: 'Little Angel Series',
      colour_or_shade_name_and_number: '3CL001W',
      volume_in_millilitres: 3,
    },
  )
  expect(p).toMatchObject({
    brand: 'Flower Knows',
    kind: 'Face primer',
    series: 'Little Angel Collection',
    colourLabel: '',
    capture: { grams: 50 },
  })
  expect(p?.capture?.ml).toBeUndefined()
})
test('accepts fragrance concentrations and explicit volumes, wardrobe types and confirmed aliases', () => {
  expect(
    capture('Eau de Parfum\n50 ml', { product_type: 'Perfume', fragrance_concentration: 'Eau de Parfum' }),
  ).toMatchObject({ kind: 'Fragrances', format: 'Eau de Parfum', volume: '50' })
  const model = {
    brand: '牌子',
    category: 'fashion',
    product_type: 'Sweater',
    clothing_size: 'M',
    material_composition: 'Wool',
  }
  const p = capture('牌子', model)!
  expect(p).toMatchObject({
    collection: 'fashion',
    kind: 'Tops',
    format: 'Sweater',
    size: 'M',
    material: 'Wool',
  })
  expect(capture('牌子', model, [{ ...p, brand: 'Confirmed' }])?.brand).toBe('Confirmed')
})
