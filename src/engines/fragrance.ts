import { beautyAffinity } from './beauty.ts'
import { coverOf } from '../shared/inventory.ts'
import type { Item } from '../shared/inventory.ts'
import { productTitle, scentFamilies } from '../domain/products.ts'
type Fragrance = Extract<Item, { kind: 'Fragrances' }>
interface Profile {
  idea: string
  families: Record<string, number>
  blends: string[]
  notes: RegExp
}
export const scentStyles: Record<string, Profile> = {
  Goth: {
    idea: 'Herbal woods, incense, dark rose or amber',
    families: { Amber: 4, Leather: 4, Woody: 3.5, Chypre: 3.5, Spicy: 3, Aromatic: 2, Rose: 2 },
    blends: ['Aromatic Woody', 'Amber Woody', 'Leather Spicy', 'Rose Woody', 'Rose Amber', 'Chypre Woody'],
    notes:
      /\b(?:medicin\w*|herb\w*|incense|oud|agarwood|patchouli|smok\w*|black rose|dark rose|myrrh|leather|plum|amber|labdanum|wormwood|mugwort|vetiver|resin\w*)\b|中药|中藥|草药|草藥|沉香|焚香/i,
  },
  Y2K: {
    idea: 'Juicy fruit, sparkling citrus or sweet vanilla',
    families: {
      Fruity: 4,
      Citrus: 3.5,
      Gourmand: 3.5,
      Aquatic: 3,
      Sweet: 3,
      Vanilla: 3,
      Caramel: 3,
      Fresh: 2,
      Milky: 2,
    },
    blends: [
      'Fruity Sweet',
      'Fruity Citrus',
      'Fruity Aquatic',
      'Vanilla Caramel',
      'Gourmand Fruity',
      'Citrus Fresh',
    ],
    notes:
      /\b(?:peach|lychee|strawberry|raspberry|apple|pineapple|candy|caramel|vanilla|mandarin|grapefruit|bubblegum|watermelon|pear)\b/i,
  },
  Bold: {
    idea: 'Vivid spices, rich white flowers or leather',
    families: { Spicy: 4, Leather: 4, Amber: 3.5, Floral: 2.5, Rose: 3, Woody: 2, Chypre: 3 },
    blends: ['Spicy Amber', 'Spicy Woody', 'Leather Woody', 'Leather Floral', 'Amber Floral', 'Spicy Rose'],
    notes:
      /\b(?:pepper|saffron|tuberose|ginger|cinnamon|leather|orchid|jasmine|cherry|clove|cardamom|gardenia)\b/i,
  },
  Natural: {
    idea: 'Fresh greens, herbal tea or clean musk',
    families: { Green: 4, Fresh: 4, Tea: 3.5, Citrus: 3.5, Aquatic: 3, Aromatic: 3, Musky: 2, Woody: 1 },
    blends: ['Green Aromatic', 'Green Fresh', 'Citrus Tea', 'Fresh Musky', 'Citrus Aquatic', 'Green Tea'],
    notes:
      /\b(?:tea|grass|bergamot|lemon|neroli|fig leaf|mint|sage|sea salt|clean musk|basil|rosemary|lavender|bamboo)\b/i,
  },
  'Soft glam': {
    idea: 'Velvety musk, powdery florals or warm sandalwood',
    families: { Musky: 4, Woody: 3, Powdery: 4, Amber: 3, Milky: 3, Vanilla: 3, Floral: 3, Caramel: 2 },
    blends: [
      'Musky Floral',
      'Powdery Floral',
      'Amber Vanilla',
      'Milky Vanilla',
      'Woody Floral',
      'Woody Amber',
      'Musky Powdery',
    ],
    notes:
      /\b(?:musk|milk|cream|caramel|iris|orris|sandalwood|tonka|vanilla|cashmere|powdery?|heliotrope)\b/i,
  },
  Coquette: {
    idea: 'Soft rose, peony or sugared berries',
    families: {
      Floral: 4,
      Rose: 4,
      Fruity: 3,
      Gourmand: 3,
      Sweet: 3,
      Honey: 3,
      Milky: 3,
      Vanilla: 3,
      Powdery: 3,
    },
    blends: [
      'Floral Fruity',
      'Floral Milky',
      'Floral Honey',
      'Floral Sweet',
      'Rose Powdery',
      'Rose Vanilla',
      'Fruity Sweet',
    ],
    notes:
      /\b(?:rose|peony|violet|strawberry|raspberry|marshmallow|honey|milk|cream|sugar|cherry blossom|lily of the valley)\b/i,
  },
}
export function scentScore(p: Fragrance, profile: Profile) {
  const selected = new Set(scentFamilies(p))
  const family = Math.max(
    0,
    ...Array.from(selected, (f) => (Object.hasOwn(profile.families, f) ? profile.families[f] : 0)),
  )
  const blend = profile.blends.some((pair) => pair.split(' ').every((f) => selected.has(f)))
  // Count distinct notes once, even if repeated across the opening and dry-down.
  const matches = new Set(
    [p.topNotes, p.heartNotes, p.baseNotes]
      .flatMap((v) => (v || '').toLowerCase().split(/[,;·/，、\n]/))
      .map((v) => v.trim())
      .filter((v) => profile.notes.test(v)),
  )
  return family + (blend ? 2 : 0) + Math.min(3, matches.size) * 1.5
}
export function scentId(p: Fragrance) {
  return p.uid
}
export function availableFragrance(p: Item): p is Fragrance {
  return (
    p.collection !== 'fashion' &&
    p.kind === 'Fragrances' &&
    !p.archivedAt &&
    !p.setAside &&
    String(p.remaining) !== '0'
  )
}
export function pairScent(list: Item[], style: string, previous = '', random = Math.random, occasion = '') {
  const profile = scentStyles[style],
    idea = profile.idea
  const choices = []
  for (const p of list) {
    if (!availableFragrance(p)) continue
    const key = scentId(p)
    const score = scentScore(p, profile)
    const name = [p.brand, p.series, productTitle(p)].filter(Boolean).join(' · ')
    choices.push({ key, name, place: p.place || '', family: p.detail, cover: coverOf(p), score, idea })
  }
  if (!choices.length) return
  const best = Math.max(...choices.map((x) => x.score))
  const close = choices.filter((x) => x.score >= best - 1.25 && (!best || x.score))
  const fresh = close.filter((x) => x.key !== previous)
  const pool = fresh.length ? fresh : close
  const preferences = new Map(
    list.filter(availableFragrance).map((p) => [p.uid, beautyAffinity(p, style, occasion)]),
  )
  const weights = pool.map((x) => Math.exp(x.score - best + preferences.get(x.key)!))
  let draw = random() * weights.reduce((sum, w) => sum + w, 0)
  return pool.find((_, i) => (draw -= weights[i]) < 0) || pool[pool.length - 1]
}
