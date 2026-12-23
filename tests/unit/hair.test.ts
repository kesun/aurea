import { itemSchema } from '../../src/shared/inventory'
import { previousAccessories } from '../../src/domain/hairAccessories'
import { expect, test } from 'vitest'
import { hairCatalogue, jumbo, oversized, regular } from '../../src/domain/hairstyles'
import { matchKit } from '../../src/engines/hair'
import { styleTags, validHairPrefs } from '../../src/domain/style'
import { hairIndex, hairResults } from '../../src/client/features/hairResults'

test('all hairstyle tags are searchable and accessory matches respect quantity and availability', () => {
  expect(new Set(hairCatalogue.map((h) => h.id)).size).toBe(72)
  for (const style of hairCatalogue) {
    expect(style.tags.every((t) => styleTags.includes(t))).toBe(true)
    matchKit(style, [])
  }
  const pair = hairCatalogue.find((h) => h.id === 25)!
  const clips = {
    uid: 'a'.repeat(32),
    seasons: [],
    collection: 'fashion' as const,
    brand: '',
    place: '',
    photos: [],
    size: '',
    material: '',
    kind: 'Hair accessories',
    format: 'Alligator clip',
    attributes: { Decoration: 'Butterfly' },
    quantity: 2,
    shades: [],
  }
  for (const format of Object.keys(previousAccessories)) {
    expect(itemSchema.parse({ ...clips, format }).format).toBe(format)
  }
  expect(matchKit(pair, [clips]).missing).toHaveLength(0)
  expect(matchKit(pair, [{ ...clips, quantity: 1 }])).toMatchObject({ matched: [], missing: [] })
  expect(matchKit(pair, [{ ...clips, wearState: 'In laundry' }]).matched).toEqual([])
  const item = (format: string, quantity = 1) => ({
    ...clips,
    format: [jumbo, oversized].includes(format) ? 'Scrunchie' : format,
    size: format === jumbo ? 'Jumbo' : format === oversized ? 'Oversized' : '',
    attributes: {},
    quantity,
  })
  const match = (id: number, ...stock: Parameters<typeof matchKit>[1]) =>
    matchKit(
      hairCatalogue.find((h) => h.id === id)!,
      stock,
    )
  const pearls = { ...item('Pin', 5), attributes: { Decoration: 'Pearl' } }
  expect(match(44, item('Pin', 5), pearls).matched[0].p).toBe(pearls)
  expect(match(44, item('Pearl pin', 5)).missing).toEqual([])
  expect(match(25, item('Snap clip', 2), clips).matched[0].p).toBe(clips)
  expect(match(38, item('Jumbo statement lace scrunchie'), item('Elastic')).missing).toEqual([])
  expect(match(9, item(jumbo, 4)).matched).toEqual([])
  expect(match(23, item(jumbo, 2)).matched).toEqual([])
  expect(match(23, item(oversized, 2)).matched).toMatchObject([{ count: 2 }])
  expect(match(5, item(regular, 2), item(jumbo, 2)).matched).toMatchObject([
    { p: { format: regular, size: 'Jumbo' }, count: 1 },
  ])
  expect(match(5, item(regular, 2)).matched).toHaveLength(1)
  const lace = { ...item(jumbo), attributes: { Hold: 'Decorative' } }
  expect(match(37, lace, item('Bobby pin', 2))).toMatchObject({ missing: [], matched: [{ p: lace }] })
  expect(match(37, lace, item('Bobby pin', 2), item('Elastic')).missing).toEqual([])
  expect(match(38, { ...lace, wearState: 'Set aside' }, item('Elastic'))).toMatchObject({
    missing: [],
    matched: [],
  })
  expect(match(40, item('Elastic'), item(jumbo))).toMatchObject({ missing: [], matched: [] })
  expect(match(40, item(regular))).toMatchObject({ matched: [{ count: 1 }] })
  expect(match(3)).toMatchObject({ missing: [], matched: [] })
  expect(match(7)).toMatchObject({ missing: ['Large claw clip'] })
  expect(match(7, { ...item('Claw clip'), size: 'Small' }).missing).toHaveLength(1)
  for (const [id, format] of [
    [10, 'Hair cuff'],
    [16, 'Ribbon'],
    [23, regular],
    [33, 'Flower clip'],
    [57, 'Pearl pin'],
  ] as const) {
    const single = item(format)
    const other = { ...single, uid: 'b'.repeat(32) }
    expect(match(id, single, other)).toMatchObject({ matched: [], missing: [] })
    expect(match(id, single, { ...other, quantity: 2 })).toMatchObject({
      matched: [{ count: 2, p: { uid: other.uid } }],
      missing: [],
    })
  }
})

test('lace sizes are searchable and saved preferences cover the catalogue', () => {
  const index = hairIndex([], '')
  const filters = { flag: '', kit: '', level: '', shape: '', time: '' }
  const find = (query: string) =>
    hairResults(index, {}, { ...filters, query })
      .rows.map((r) => r.h.id)
      .sort((a, b) => a - b)
  expect(find('jumbo')).toEqual([5, 27, 37, 38, 39])
  expect(find('oversized')).toEqual([23, 24, 40, 41, 42])
  expect(find('lace')).toHaveLength(10)
  expect(validHairPrefs({ 1: ['Favourite'], 72: ['Learned'] })).toBe(true)
  expect(validHairPrefs({ 73: ['Favourite'] })).toBe(false)
})
