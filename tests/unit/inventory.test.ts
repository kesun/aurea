import { it, expect } from 'vitest'
import { inventorySchema, readBackup } from '../../src/shared/inventory.ts'
const p = {
  kind: 'Lip',
  brand: 'A',
  place: 'Shelf',
  cover: '',
  openPhoto: '',
  shades: [{ c: '#ab3344', n: 'Rose', f: 'Gloss' }],
  customKey: 'preserved',
}
it('round trips existing data and unknown fields', () => {
  const snapshot = { aurea: 1, items: [p], hairPrefs: { 25: ['Favourite'] } }
  expect(readBackup(snapshot)).toEqual({ items: [p], hairPrefs: snapshot.hairPrefs })
  expect(readBackup({ earlier: 1, items: [p] }).items).toEqual([p])
})
it('rejects mixed categories, duplicate ids and invalid images', () => {
  const bad = { ...p, uid: 'a'.repeat(32) }
  expect(inventorySchema.safeParse({ rev: 1, items: [bad, bad] }).success).toBe(false)
  for (const item of [
    { ...p, kind: 'Fragrances' },
    { ...p, archivedAt: -1 },
    { ...p, cover: '/photo/file' },
  ])
    expect(() => readBackup({ aurea: 1, items: [item] })).toThrow()
})
