import { expect, test } from 'vitest'
import { initialBrief, suggestCanvas } from '../../src/client/features/concierge'
import { blank, type Canvas } from '../../src/client/stores/atelier'
import { itemSchema } from '../../src/shared/inventory'
import { hairCatalogue } from '../../src/domain/hairstyles'

const random = () => 0.5
function piece(id: number, kind: string, format: string, colour: string, extra = {}) {
  return itemSchema.parse({
    uid: String(id).padStart(32, '0'),
    collection: 'fashion',
    kind,
    format,
    brand: 'House',
    name: format,
    place: 'Rail',
    photos: [],
    shades: [],
    size: '',
    material: '',
    seasons: [],
    colours: [colour],
    ...extra,
  })
}
const blue = piece(1, 'Tops', 'Blouse', '#2168da')
const coral = piece(2, 'Tops', 'Blouse', '#ee6838')
const clip = piece(3, 'Hair accessories', 'Barrette', '#fab982')
const available = { items: [blue, coral, clip], hairPrefs: {} }
test('a palette can guide the outfit without replacing fixed pieces or changing the original', () => {
  const warm = { ...initialBrief, colour: 'Warm' }
  const cool = { ...initialBrief, colour: 'Cool' }
  const ids = (base: Canvas, brief: typeof warm) =>
    suggestCanvas(available, [], base, brief, 'outfit', random).look.outfit
  expect(ids(blank, warm)).toEqual([{ uid: coral.uid, locked: false }])
  expect(ids(blank, cool)).toEqual([{ uid: blue.uid, locked: false }])
  const fixed = { ...blank, outfit: [{ uid: blue.uid, locked: true }] }
  expect(ids(fixed, warm)).toEqual(fixed.outfit)
  expect(blank.outfit).toEqual([])
})
test('whole-look suggestions match the kit and retain every section lock', () => {
  const base: Canvas = { ...blank, outfit: [{ uid: blue.uid, locked: true }] }
  const next = suggestCanvas(available, [], base, initialBrief, 'all', random).look
  const withoutClip = suggestCanvas(
    { items: [blue, coral], hairPrefs: {} },
    [],
    base,
    initialBrief,
    'all',
    random,
  ).look
  expect(next.hair).toBe(withoutClip.hair)
  expect(next.outfit).not.toContainEqual({ uid: clip.uid, locked: false })
  expect(next.outfit).toContainEqual(base.outfit[0])
  const fixed: Canvas = { ...next, locks: ['outfit', 'hair', 'fragrance', 'makeup'] }
  const result = suggestCanvas(available, [], fixed, initialBrief, 'all')
  expect(result.changed).toBe(false)
  expect(result.look).toEqual(fixed)
})
test('empty inventory still supports quick hair ideas, honours exclusions and assumes basic tools', () => {
  const base: Canvas = { ...blank, hair: 1 }
  const result = suggestCanvas(
    { items: [], hairPrefs: { 2: ['Unsuitable'] } },
    [],
    base,
    { ...initialBrief, minutes: 5 },
    'hair',
    random,
  )
  expect(result.changed).toBe(true)
  expect(result.look.hair).not.toBe(2)
  expect(hairCatalogue.find((h) => h.id === result.look.hair)?.time).toBeLessThanOrEqual(5)
  expect(result.notes).toEqual([])
  expect(result.look.outfit).toEqual([])
})
test('a hair-only preview respects outfit locks and never inserts accessories', () => {
  const base: Canvas = { ...blank, locks: ['outfit'], outfit: [{ uid: blue.uid, locked: false }] }
  const result = suggestCanvas(available, [], base, initialBrief, 'hair', random)
  expect(result.look.outfit).toEqual(base.outfit)
  expect(result.look.hair).not.toBeNull()
  expect(result.reasons.join()).not.toContain('Barrette')
})

test('an evening outfit guides the fragrance without any makeup inventory', () => {
  const top = piece(4, 'Tops', 'Blouse', '#222222', { aesthetics: ['Goth'] })
  const bottle = (name: string, detail: string, id: string) =>
    itemSchema.parse({
      uid: id.repeat(32),
      name,
      detail,
      kind: 'Fragrances',
      format: 'Eau de Parfum',
      brand: 'House',
      place: 'Shelf',
      shades: [],
      photos: [],
    })
  const amber = bottle('Night', 'Amber', 'a')
  const fruit = bottle('Day', 'Fruity', 'b')
  const base: Canvas = { ...blank, outfit: [{ uid: top.uid, locked: true }] }
  const result = suggestCanvas(
    { items: [top, fruit, amber], hairPrefs: {} },
    [],
    base,
    initialBrief,
    'fragrance',
    random,
  )
  expect(result.look.fragrance).toBe(amber.uid)
  expect(result.look.makeup).toEqual([])
  expect(result.look.hair).toBeNull()
})

test('twin tails stay available with basic elastics and only use complete matching pairs', () => {
  const hairPrefs = Object.fromEntries(
    hairCatalogue.filter((h) => h.id !== 23).map((h) => [h.id, ['Unsuitable']]),
  )
  const scrunchie = piece(10, 'Hair accessories', 'Scrunchie', '#2168da', { size: 'Small' })
  const other = piece(11, 'Hair accessories', 'Scrunchie', '#cc7722')
  const suggest = (...items: typeof available.items) =>
    suggestCanvas({ items, hairPrefs }, [], blank, initialBrief, 'all', random)
  for (const result of [suggest(), suggest(scrunchie, other)]) {
    expect(result.look.hair).toBe(23)
    expect(result.look.outfit).toEqual([])
    expect(result.notes).toEqual([])
    expect(result.reasons.join()).toContain('Twin tails')
  }
  const paired = suggest({ ...scrunchie, quantity: 2 })
  expect(paired.look.outfit).toEqual([{ uid: scrunchie.uid, locked: false }])
  expect(paired.reasons.join()).toContain('2 × Scrunchie')
})

test('a piece reroll changes only that slot and respects locks', () => {
  const base: Canvas = {
    ...blank,
    outfit: [
      { uid: blue.uid, locked: false },
      { uid: clip.uid, locked: true },
    ],
    hair: 12,
    fragrance: 'saved',
  }
  const swap = (uid: string) => suggestCanvas(available, [], base, initialBrief, 'outfit', random, uid)
  expect(swap(blue.uid).look).toEqual({
    ...base,
    outfit: [{ uid: coral.uid, locked: false }, base.outfit[1]],
  })
  expect(swap(clip.uid).changed).toBe(false)
})
test('a lip reroll changes only the lip and leaves the outfit, hair and other shades in place', () => {
  const row = {
    key: 'lip',
    name: 'Tint',
    kind: 'Lip',
    format: 'Lipstick',
    finish: '',
    surface: '',
    place: 'Case',
  }
  const shades = ['#a35052', '#c87972', '#92274a'].map((c, i) => ({
    ...row,
    productKey: row.key,
    key: 'lip' + i,
    c,
    finish: 'Matte',
  }))
  const base: Canvas = {
    ...blank,
    outfit: [{ uid: blue.uid, locked: false }],
    hair: 12,
    fragrance: 'saved',
    makeup: [{ ...shades[1], kind: 'Blush', key: 'blush' }, shades[0]],
  }
  const reroll = suggestCanvas(
    available,
    [{ ...row, shades }],
    base,
    initialBrief,
    'makeup',
    random,
    shades[0].key,
  )
  expect(reroll.changed).toBe(true)
  expect(reroll.look.makeup[1].key).not.toBe(shades[0].key)
  expect(reroll.look).toEqual({ ...base, makeup: [base.makeup[0], reroll.look.makeup[1]] })
})
