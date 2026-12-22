import { changeOutfit, refreshOutfit, useOutfit, undoOutfit } from '../../src/client/stores/outfit'
import { expect, test } from 'vitest'
import { itemSchema } from '../../src/shared/inventory'
import { defaultBrief, suggestOutfit, weatherOptions, pairingHints } from '../../src/engines/outfit'
import { adventures, assessPair } from '../../src/engines/styling'
import { occasions } from '../../src/domain/style'
let id = 0
function piece(
  kind: string,
  format: string,
  attributes: Record<string, string> = {},
  extra: Record<string, unknown> = {},
) {
  const p = itemSchema.parse({
    collection: 'fashion',
    uid: (++id).toString(16).padStart(32, '0'),
    brand: 'Studio',
    place: 'Shelf',
    name: format,
    kind,
    format,
    attributes,
    size: '',
    material: '',
    photos: [],
    shades: [],
    seasons: [],
    ...extra,
  })
  if (!p.collection) throw Error()
  return p
}
const top = piece(
  'Tops',
  'Blouse',
  { Fit: 'Oversized', Pattern: 'Floral', Formality: 'Business' },
  { colours: ['#993355'], aesthetics: ['Romantic'] },
)
const pants = piece(
  'Bottoms',
  'Trousers',
  { Silhouette: 'Slim', Pattern: 'Solid', Formality: 'Business' },
  { colours: ['#993355'], aesthetics: ['Romantic'] },
)
const dress = piece('Dresses & one-pieces', 'Dress', { Formality: 'Cocktail' }, { aesthetics: ['Goth'] })
const coat = piece('Outerwear', 'Coat', { Layering: 'Close fit' })
const jacket = piece('Outerwear', 'Jacket', { Layering: 'Room for knitwear' })
const dry = piece('Shoes', 'Sandals', { 'Weather protection': 'Dry only' })
const boots = piece('Shoes', 'Boots', { 'Weather protection': 'Waterproof' })
const bag = piece('Bags', 'Tote', { Hardware: 'Gold' })
const earrings = piece('Jewellery', 'Earrings', { Hardware: 'Gold' })
const away = piece('Bags', 'Clutch', {}, { wearState: 'In laundry' })
const stock = [
  top,
  pants,
  dress,
  coat,
  jacket,
  dry,
  boots,
  bag,
  earrings,
  away,
  piece('Scarves', 'Winter scarf'),
  piece('Hair accessories', 'Bow'),
  piece('Headwear', 'Hat'),
]
test('multi-reason hints and structural exclusions', () => {
  const hints = pairingHints(pants, [top], 'Balanced').join(' ')
  for (const t of ['Balanced silhouette', 'Print balanced', 'Repeats', 'Romantic', 'Work', 'Blouse'])
    expect(hints).toContain(t)
  expect(pairingHints(coat, [top], 'Balanced')).toEqual([])
  expect(assessPair(bag, earrings).reasons).toContain('Matching hardware · Gold')
  expect(suggestOutfit(stock, [dress, top], defaultBrief, []).pieces).toBeUndefined()
  expect(suggestOutfit(stock, [away], defaultBrief, []).pieces).toBeUndefined()
})
test('partial wardrobes, unavailable pieces and rerolls', () => {
  expect(suggestOutfit([away], [], defaultBrief, []).pieces).toBeUndefined()
  expect(suggestOutfit([bag], [], defaultBrief, []).message).toContain('Partial')
  expect(suggestOutfit([dry, boots], [], defaultBrief, [dry.uid]).pieces).toEqual([boots])
  expect(suggestOutfit([top, coat, pants], [top], defaultBrief, []).pieces).toEqual([top, pants])
})
test('styling preferences guide choices', () => {
  const skirt = piece('Bottoms', 'Skirt', { Formality: 'Formal' }, { aesthetics: ['Goth'] })
  expect(
    suggestOutfit([pants, skirt], [], { ...defaultBrief, occasion: 'Gala', aesthetics: ['Goth'] }, []).pieces,
  ).toEqual([skirt])
  const print = piece('Bottoms', 'Skirt', { Pattern: 'Stripe' })
  expect(assessPair(top, print, 'Safe').score).toBeLessThan(assessPair(top, print, 'Experimental').score)
})
test('coordinated outfits across 210 briefs and lock combinations', () => {
  for (const weather of weatherOptions)
    for (const occasion of occasions)
      for (const adventure of adventures)
        for (const locked of [[top], [dress]]) {
          const look = suggestOutfit(
            stock,
            locked,
            { ...defaultBrief, weather, occasion, adventure, aesthetics: ['Goth', 'Romantic'] },
            [],
            () => 0.5,
          ).pieces!
          expect(look).toContain(locked[0])
          expect(look).not.toContain(away)
          expect(new Set(look).size).toBe(look.length)
          expect(look.includes(top)).toBe(!look.includes(dress))
          expect(look.includes(pants)).toBe(look.includes(top))
          if (weather === 'Rainy' || weather === 'Snowy') expect(look).toContain(boots)
          if ((weather === 'Cold' || weather === 'Snowy') && look.includes(top))
            expect(look).toContain(jacket)
          if (weather === 'Hot') expect(look.some((p) => p.kind === 'Outerwear')).toBe(false)
        }
})

test('inventory changes remove unavailable picks and prevent stale undo', () => {
  changeOutfit([
    { uid: top.uid, locked: true },
    { uid: bag.uid, locked: false },
  ])
  refreshOutfit([top, { ...bag, setAside: true }])
  expect(useOutfit.getState().draft).toEqual([{ uid: top.uid, locked: true }])
  changeOutfit([])
  refreshOutfit([{ ...top, wearState: 'In laundry' }])
  undoOutfit()
  expect(useOutfit.getState().draft).toEqual([])
  expect(useOutfit.getState().previous).toBeNull()
})

test('snow favours warm protected layers and low boots', () => {
  const parka = piece(
    'Outerwear',
    'Parka',
    { Warmth: 'Very warm', 'Weather protection': 'Water resistant' },
    { seasons: ['Winter'] },
  )
  const shell = piece('Outerwear', 'Jacket', { Warmth: 'Light', 'Weather protection': 'Waterproof' })
  const heels = piece('Shoes', 'Boots', { 'Heel height': 'High', 'Weather protection': 'Waterproof' })
  const flat = piece('Shoes', 'Boots', { 'Heel height': 'Flat', 'Weather protection': 'Waterproof' })
  const look = suggestOutfit(
    [dress, shell, parka, heels, flat, dry],
    [dress],
    { ...defaultBrief, weather: 'Snowy' },
    [],
    () => 0.5,
  )
  expect(look.pieces).toContain(parka)
  expect(look.pieces).toContain(flat)
})

test('set priority keeps late matching pieces in play while respecting suitability', () => {
  const set = { setId: 'a'.repeat(32), setName: 'Garden' }
  const blouse = piece('Tops', 'Blouse', {}, { ...set, material: 'Cotton, Silk' })
  const skirt = piece('Bottoms', 'Skirt', {}, set)
  const others = Array.from({ length: 8 }, () => piece('Tops', 'Shirt', { Comfort: 'High' }))
  const pool = [...others, blouse, skirt]
  const prefer = { ...defaultBrief, preferSets: true }
  expect(suggestOutfit(pool, [], defaultBrief, [], () => 0).pieces).not.toContain(blouse)
  expect(suggestOutfit(pool, [], prefer, [], () => 0).pieces).toContain(blouse)
  expect(suggestOutfit(pool, [skirt], prefer, [], () => 0).pieces).toContain(blouse)
  expect(
    suggestOutfit(
      [{ ...blouse, wearState: 'In laundry' }, ...others],
      [skirt],
      prefer,
      [],
      () => 0,
    ).pieces?.some((p) => p.uid === blouse.uid),
  ).toBe(false)
  expect(assessPair(blouse, { ...skirt, material: 'silk' }).reasons).toContain('Matching material · Silk')
  const flats = piece('Shoes', 'Flats', { 'Weather protection': 'Dry only' }, set)
  expect(
    suggestOutfit([flats, boots], [skirt], { ...prefer, weather: 'Rainy' }, [], () => 0).pieces,
  ).toContain(boots)
})
