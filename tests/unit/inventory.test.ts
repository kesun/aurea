import { it, expect } from 'vitest'
import { collectionSchema, readBackup } from '../../src/shared/inventory.ts'
const p = {
  uid: 'a'.repeat(32),
  kind: 'Lip',
  brand: 'A',
  place: 'Shelf',
  photos: [],
  shades: [{ uid: '1'.repeat(32), c: '#ab3344', n: 'Rose', f: 'Gloss' }],
}
it('round trips only current versioned inventory backups', () => {
  const snapshot = { aurea: 2, items: [p], hairPrefs: { 25: ['Favourite'] } }
  expect(readBackup(snapshot)).toEqual({ items: [p], hairPrefs: snapshot.hairPrefs })
  expect(() => readBackup({ ...snapshot, hairPrefs: { 38: ['Learned'] } })).toThrow()
  for (const version of [{ earlier: 1 }, { aurea: 1 }, { petal: 1 }])
    expect(() => readBackup({ ...version, items: [p], hairPrefs: {} })).toThrow()
  for (const invalid of [
    { uid: undefined },
    { customKey: 'unknown' },
    { shades: [p.shades[0], p.shades[0]] },
  ])
    expect(() => readBackup({ ...snapshot, items: [{ ...p, ...invalid }] })).toThrow()
})
it('rejects mixed categories, duplicate ids and invalid images', () => {
  const bad = { ...p, uid: 'a'.repeat(32) }
  expect(collectionSchema.safeParse({ rev: 1, items: [bad, bad] }).success).toBe(false)
  for (const item of [
    { ...p, kind: 'Fragrances' },
    { ...p, archivedAt: -1 },
    { ...p, photos: [{ position: -1, src: '/photo/' + 'a'.repeat(64) }] },
  ])
    expect(() => readBackup({ aurea: 2, hairPrefs: {}, items: [item] })).toThrow()
})

it('requires ordered interiors and preserves manual swatches without a raw sample', () => {
  const photo = { position: 0, src: 'data:image/jpeg;base64,/9j/2Q==', whiteRef: '#eeeeee' }
  const shade = { ...p.shades[0], point: [4, 6], tier: 0, manual: true }
  const item = { ...p, photos: [photo], shades: [shade] }
  const backup = { aurea: 2, items: [item], hairPrefs: {} }
  expect(readBackup(backup).items).toEqual([item])
  for (const patch of [
    { photos: [{ ...photo, position: 1 }] },
    { shades: [{ ...shade, tier: 1 }] },
    { shades: [{ ...shade, manual: false }] },
  ])
    expect(() => readBackup({ ...backup, items: [{ ...item, ...patch }] })).toThrow()
})

it('preserves materials, scrunchie details and mixed aesthetic strengths through JSON', () => {
  const item = {
    uid: p.uid,
    kind: 'Hair accessories',
    collection: 'fashion',
    format: 'Scrunchie',
    brand: '',
    place: '',
    size: 'Jumbo',
    material: 'Merino wool, Faux fur',
    seasons: [],
    photos: [],
    shades: [],
    quantity: 2,
    attributes: { Attachment: 'Elastic', Decoration: 'Lace' },
    aesthetics: ['Edgy', 'Coquette'],
    aestheticWeights: { Edgy: 0.35 },
  }
  const data = { items: [item], hairPrefs: { 73: ['Favourite'] } }
  expect(readBackup(JSON.parse(JSON.stringify({ aurea: 2, ...data })))).toEqual(data)
})
