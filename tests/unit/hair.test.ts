import { itemSchema } from '../../src/shared/inventory'
import { expect, test } from 'vitest'
import { hairCatalogue, jumbo, oversized, regular } from '../../src/domain/hairstyles'
import { matchKit } from '../../src/engines/hair'
import { styleTags, validHairPrefs } from '../../src/domain/style'
import { hairIndex, hairResults } from '../../src/client/features/hairResults'

test('all hairstyle tags are searchable and accessory matches respect quantity and availability', () => {
  expect(new Set(hairCatalogue.map((h) => h.id)).size).toBe(71)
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
  expect(itemSchema.safeParse({ ...clips, format: 'Bow' }).success).toBe(false)
  expect(itemSchema.safeParse(clips).success).toBe(true)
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
  const crystal = { ...item('Bobby pin', 5), attributes: { Decoration: 'Crystal' } }
  const floral = { ...item('Snap clip', 5), attributes: { Decoration: 'Flower' } }
  for (const id of [
    1, 4, 6, 8, 11, 12, 13, 14, 15, 16, 17, 18, 25, 28, 31, 33, 34, 35, 44, 57, 62, 74, 80, 89,
  ]) {
    for (const alternative of [crystal, floral])
      expect(match(id, alternative).matched, 'style ' + id).toMatchObject([
        { p: alternative, optional: true },
      ])
  }
  expect(match(25, crystal)).toMatchObject({ name: 'Paired side twists', matched: [{ count: 2 }] })
  expect(match(44, floral)).toMatchObject({ name: 'Crescent twist', matched: [{ count: 5 }] })
  expect(match(44, { ...floral, quantity: 4 }).matched).toEqual([])
  expect(match(25, { ...floral, size: 'Large' }).matched).toEqual([])
  expect(match(1, { ...crystal, format: 'U-pin' }).matched).toEqual([])
  expect(match(11, { ...crystal, format: 'U-pin' }).matched).toHaveLength(1)
  expect(match(55, crystal, floral).missing).toEqual(['Barrette'])
  expect(match(55, item('Barrette')).missing).toEqual([])
  expect(match(1, { ...crystal, aesthetics: ['Goth'] }).matched).toEqual([])
  expect(matchKit(pair, [crystal], [], () => -1).matched).toEqual([])
  expect(matchKit(pair, [clips, { ...crystal, aesthetics: ['Goth'] }], ['Goth']).matched[0].p.format).toBe(
    'Bobby pin',
  )
  expect(match(1, floral, { ...crystal, attributes: { Decoration: 'Pearl' } }).name).toBe('Side sweep')
  const bow = { ...item('Barrette', 2), attributes: { Decoration: 'Bow' } }
  for (const h of hairCatalogue.filter(
    (h) => h.finish?.options.includes('ribbon') && !h.finish.options.includes('mini') && h.finish.count === 1,
  )) {
    expect(match(h.id, bow).name).toBe(h.name)
    expect(match(h.id, bow).matched[0].p).toBe(bow)
    expect(match(h.id, { ...item('Ribbon', 2), size: 'Long' }).matched).toEqual([])
  }
  const pearls = { ...item('Pin', 5), attributes: { Decoration: 'Pearl' } }
  expect(match(44, item('Pin', 5), pearls).matched[0].p).toBe(pearls)
  expect(match(44, pearls).missing).toEqual([])
  expect(match(25, item('Snap clip', 2), clips).matched[0].p).toBe(clips)
  expect(match(84, item(jumbo), item('Elastic')).missing).toEqual([])
  const pony = hairCatalogue.find((h) => h.id === 12)!
  const silk = { ...item(regular), uid: 'c'.repeat(32), aesthetics: ['Elegant'] }
  const ribbon = { ...item('Ribbon'), uid: 'd'.repeat(32) }
  const options = [bow, silk, ribbon, item('Bobby pin'), item('Elastic'), item('Claw clip')]
  const kit = matchKit(pony, options, ['Elegant'])
  expect(kit.alternatives.map((m) => m.p)).toEqual([silk, bow, ribbon])
  expect(kit.matched).toEqual([{ p: silk, count: 1, optional: true }])
  expect(matchKit(pony, options, [], (p) => (p === ribbon ? 10 : 0)).matched[0].p).toBe(ribbon)
  expect(matchKit(pony, [], []).missing).toEqual([])
  expect(match(7, { ...item('Claw clip'), attributes: { Hold: 'Decorative' } }).missing).toEqual([
    'Large claw clip',
  ])
  expect(match(9, item(jumbo, 4)).matched).toEqual([])
  expect(match(23, item(jumbo, 2)).matched).toEqual([])
  expect(match(23, item(oversized, 2)).matched).toMatchObject([{ count: 2 }])
  expect(match(5, item(jumbo, 2), item(regular, 2)).matched).toMatchObject([
    { p: { format: regular, size: 'Jumbo' }, count: 1 },
  ])
  expect(match(5, item(regular, 2)).matched).toHaveLength(1)
  const lace = { ...item(jumbo), attributes: { Hold: 'Decorative' } }
  expect(match(84, lace, item('Bobby pin', 2))).toMatchObject({ missing: [], matched: [{ p: lace }] })
  expect(match(84, lace, item('Bobby pin', 2), item('Elastic')).missing).toEqual([])
  expect(match(84, { ...lace, wearState: 'Set aside' }, item('Elastic'))).toMatchObject({
    missing: [],
    matched: [],
  })
  expect(match(85, item('Elastic'), item(jumbo))).toMatchObject({ missing: [], matched: [] })
  expect(match(85, item(regular))).toMatchObject({ matched: [{ count: 1 }] })
  expect(match(73)).toMatchObject({ missing: [], matched: [] })
  expect(match(7)).toMatchObject({ missing: ['Large claw clip'] })
  expect(match(7, { ...item('Claw clip'), size: 'Small' }).missing).toHaveLength(1)
  for (const [id, format, decoration] of [
    [54, 'Hair cuff'],
    [16, 'Ribbon'],
    [23, regular],
    [33, 'Snap clip', 'Flower'],
    [57, 'Pin', 'Pearl'],
  ] as const) {
    const single = decoration ? { ...item(format), attributes: { Decoration: decoration } } : item(format)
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
  expect(find('jumbo')).toEqual(expect.arrayContaining([5, 39, 84, 12]))
  expect(find('oversized')).toContain(23)
  expect(find('crossed low tails')).toEqual([23])
  expect(find('ruffled twin tails')).toEqual([23])
  expect(find('bow')).toContain(75)
  expect(validHairPrefs({ 1: ['Favourite'], 73: ['Learned'] })).toBe(true)
  expect(validHairPrefs({ 90: ['Favourite'] })).toBe(true)
  expect(validHairPrefs({ 38: ['Learned'] })).toBe(false)
  expect(validHairPrefs({ 91: ['Favourite'] })).toBe(false)
  expect(hairCatalogue.some((h) => h.id === 3)).toBe(false)
  expect(find('barrette')).toContain(16)
})
