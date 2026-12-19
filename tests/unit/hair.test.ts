import { expect, test } from 'vitest'
import { hairCatalogue, matchKit } from '../../src/engines/hair'
import { styleTags } from '../../src/domain/style'

test('all hairstyle tags are searchable and accessory matches respect quantity and availability', () => {
  expect(new Set(hairCatalogue.map((h) => h.id)).size).toBe(36)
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
    format: 'Butterfly clip',
    quantity: 2,
    shades: [],
  }
  expect(matchKit(pair, [clips]).missing).toHaveLength(0)
  expect(matchKit(pair, [{ ...clips, quantity: 1 }]).missing.length).toBeGreaterThan(0)
  expect(matchKit(pair, [{ ...clips, wearState: 'In laundry' }]).missing.length).toBeGreaterThan(0)
})
