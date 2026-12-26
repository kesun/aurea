import { expect, it } from 'vitest'
import { writeRequest, currentInventory, publishInventory, useInventory } from '../../src/client/api/library'
import type { Inventory, Item } from '../../src/shared/inventory'

it('uses an item stamp only for a single in-place edit', () => {
  const item: Item = {
    uid: 'a'.repeat(32),
    kind: 'Fragrances',
    brand: 'Test',
    place: 'Drawer',
    photos: [],
    shades: [],
  }
  const other = { ...item, uid: 'b'.repeat(32) }
  const previous: Inventory = {
    generation: crypto.randomUUID(),
    rev: 10,
    items: [item, other],
    itemRevisions: { [item.uid!]: 7 },
    hairPrefs: {},
  }
  const edited = { ...item, place: 'Case' }
  expect(writeRequest(previous, { ...previous, items: [edited, other] })).toEqual({
    url: '/library/' + item.uid,
    payload: { item: edited, revision: 7, baseRev: 10 },
  })
  for (const patch of [
    { items: [edited] },
    { items: [other, item] },
    { items: [edited, { ...other }] },
    { items: [item, other, edited] },
    { hairPrefs: {}, items: [edited, other] },
    { rev: 9, items: [edited, other] },
  ]) {
    const next = { ...previous, ...patch }
    expect(writeRequest(previous, next)).toEqual({ url: '/library', payload: next })
  }
})
it('keeps the accepted inventory and revision together when older reads arrive', () => {
  const latest = { generation: crypto.randomUUID(), itemRevisions: {}, rev: 5, items: [], hairPrefs: {} }
  try {
    publishInventory(latest)
    publishInventory({ ...latest, rev: 4 })
    expect(currentInventory()).toBe(latest)
    const restored = { ...latest, generation: crypto.randomUUID(), rev: 2 }
    publishInventory(restored)
    expect(currentInventory()).toBe(restored)
  } finally {
    useInventory.setState(undefined, true)
  }
})
