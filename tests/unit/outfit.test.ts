import { changeOutfit, refreshOutfit, useOutfit, undoOutfit } from '../../src/client/stores/outfit'
import { expect, test } from 'vitest'
import { itemSchema } from '../../src/shared/inventory'
import {
  defaultBrief,
  suggestOutfit,
  weatherOptions,
  conflicts,
  pairingHints,
} from '../../src/engines/outfit'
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
  piece('Hair accessories', 'Barrette', { Decoration: 'Bow' }),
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
test('dry-only bags stay out of wet weather suggestions unless locked', () => {
  const tote = piece('Bags', 'Tote', { 'Weather protection': 'Dry only' })
  const suggest = (weather: (typeof weatherOptions)[number], locked: (typeof tote)[] = []) =>
    suggestOutfit([top, pants, tote], locked, { ...defaultBrief, weather }, [], () => 0).pieces!
  expect(suggest('Mild')).toContain(tote)
  for (const weather of ['Rainy', 'Snowy'] as const) {
    expect(suggest(weather)).not.toContain(tote)
    expect(suggest(weather, [tote])).toContain(tote)
  }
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

test('winter outfits vary accents independently of stock size and keep weather protection', () => {
  const hat = piece('Headwear', 'Beanie')
  const scarf = piece('Scarves', 'Winter scarf')
  const base = piece('Dresses & one-pieces', 'Dress')
  const winter = [base, piece('Outerwear', 'Parka'), boots, hat, scarf]
  function rates(aesthetic: string, items = winter) {
    let seed = 19
    const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
    let hats = 0,
      scarves = 0,
      neither = 0
    for (let i = 0; i < 400; i++) {
      const picks = suggestOutfit(
        items,
        [],
        { ...defaultBrief, weather: 'Cold', aesthetics: [aesthetic] },
        [],
        random,
      ).pieces!
      expect(picks).toContain(winter[1])
      expect(picks).toContain(boots)
      const withHat = picks.some((p) => p.kind === 'Headwear')
      if (withHat) hats++
      if (picks.includes(scarf)) scarves++
      if (!withHat && !picks.includes(scarf)) neither++
    }
    return { hats, scarves, neither }
  }
  const minimal = rates('Minimalist')
  const street = rates('Streetwear')
  const paris = rates('Parisian')
  expect(street.hats).toBeGreaterThan(minimal.hats + 100)
  expect(paris.scarves).toBeGreaterThan(street.scarves + 50)
  expect(paris.neither).toBeGreaterThan(10)
  expect(minimal.hats).toBeGreaterThan(20)
  expect(
    rates('Minimalist', [...winter, ...Array.from({ length: 8 }, () => piece('Headwear', 'Beanie'))]).hats,
  ).toBeLessThan(120)
  expect(
    suggestOutfit(winter, [scarf], { ...defaultBrief, weather: 'Cold' }, [], () => 0.99).pieces,
  ).toContain(scarf)
})

test('rerolling never forces a good set apart when set priority is on', () => {
  const set = { setId: 'a'.repeat(32), setName: 'Rose' }
  const blouse = piece('Tops', 'Blouse', {}, set)
  const skirt = piece('Bottoms', 'Skirt', {}, set)
  const jeans = piece('Bottoms', 'Jeans')
  const prefer = { ...defaultBrief, preferSets: true }
  const previous = [blouse.uid, skirt.uid]
  const stock = [blouse, skirt, jeans]
  expect(suggestOutfit(stock, [blouse], defaultBrief, previous, () => 0.5).pieces).toEqual([blouse, jeans])
  const repeat = suggestOutfit(stock, [blouse], prefer, previous, () => 0.5)
  expect(repeat.pieces).toBeUndefined()
  expect(repeat.message).toContain('matching set')
  const other = { setId: 'b'.repeat(32), setName: 'Ocean' }
  const shirt = piece('Tops', 'Shirt', {}, other)
  const shorts = piece('Bottoms', 'Shorts', {}, other)
  expect(suggestOutfit([...stock, shirt, shorts], [], prefer, previous, () => 0.5).pieces).toEqual([
    shirt,
    shorts,
  ])
})

test('a coordinated core remains a priority even with high scoring separates and shoes', () => {
  const set = { setId: 'c'.repeat(32), setName: 'Evening' }
  const blouse = piece('Tops', 'Blouse', {}, set)
  const skirt = piece('Bottoms', 'Skirt', {}, set)
  const outfit = [blouse, skirt, boots]
  const pool = [...outfit, dress]
  const brief = { ...defaultBrief, weather: 'Snowy' as const }
  expect(suggestOutfit(pool, [], brief, [], () => 0.5).pieces).toContain(dress)
  expect(suggestOutfit(pool, [], { ...brief, preferSets: true }, [], () => 0.5).pieces).toEqual(outfit)
})

test('with equal styling evidence, only the checked toggle rewards shared set IDs', () => {
  const pool = ['a', 'b', 'c'].flatMap((letter) => {
    const set = { setId: letter.repeat(32), setName: letter }
    return [piece('Tops', 'Blouse', {}, set), piece('Bottoms', 'Skirt', {}, set)]
  })
  function paired(preferSets: boolean) {
    let seed = 152
    const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
    let pairs = 0
    for (let i = 0; i < 600; i++) {
      const [a, b] = suggestOutfit(pool, [], { ...defaultBrief, preferSets }, [], random).pieces!
      if (a.setId === b.setId) pairs++
    }
    return pairs
  }
  expect(paired(false)).toBeGreaterThan(155)
  expect(paired(false)).toBeLessThan(245)
  expect(paired(true)).toBe(600)
})

test('a bodysuit needs bottoms and may take a mid layer and outerwear', () => {
  const base = piece('Tops', 'Bodysuit')
  const zip = piece('Tops', 'Zip-up top', { Fit: 'Fitted', 'Intended use': 'Activewear' })
  const leggings = piece('Bottoms', 'Leggings', { Stretch: 'High', 'Intended use': 'Activewear' })
  expect(suggestOutfit([base], [], defaultBrief, []).message).toContain('Add bottoms')
  expect(assessPair(zip, leggings, 'Balanced').reasons).toContain('Coordinated activewear')
  const cold = { ...defaultBrief, weather: 'Cold' as const }
  const stock = [base, zip, leggings, coat]
  expect(suggestOutfit(stock, [base, coat], cold, [], () => 0).pieces).toEqual([base, coat, leggings, zip])
  expect(suggestOutfit(stock, [zip, coat], cold, [], () => 0).pieces).toContain(base)
  expect(suggestOutfit(stock, [base], { ...cold, weather: 'Hot' }, [], () => 0).pieces).toEqual([
    base,
    leggings,
  ])
})
test('mid layers never stand in for a base or allow a third top', () => {
  const mid = piece('Tops', 'Sweatshirt', { 'Layer role': 'Mid layer' })
  const track = piece('Outerwear', 'Track jacket')
  const joggers = piece('Bottoms', 'Sweatpants')
  const base = piece('Tops', 'Camisole')
  const hoodie = piece('Tops', 'Hoodie')
  const stock = [mid, base, hoodie, track, joggers]
  expect(suggestOutfit([mid, joggers], [mid], defaultBrief, []).message).toContain('Add a top')
  expect(suggestOutfit(stock, [base, mid, hoodie], defaultBrief, []).pieces).toBeUndefined()
  expect(suggestOutfit(stock, [base, mid, track], defaultBrief, []).pieces).toEqual([
    base,
    mid,
    track,
    joggers,
  ])
})

test('cold rolls never stack sweatshirts, even with locks and set priority', () => {
  const set = { setId: 'a'.repeat(32), setName: 'Campus' }
  const a = piece('Tops', 'Sweatshirt', {}, set)
  const b = piece('Tops', 'Sweatshirt', {}, set)
  const tee = piece('Tops', 'T-shirt')
  const brief = { ...defaultBrief, weather: 'Cold' as const, preferSets: true }
  for (const locked of [[], [a], [b]]) {
    const roll = suggestOutfit([a, b, pants], locked, brief, [], () => 0)
    expect(roll.pieces?.filter((p) => p.kind === 'Tops')).toHaveLength(1)
  }
  expect(suggestOutfit([a, b, tee, pants], [a], brief, [], () => 0).pieces).toEqual([a, pants, tee])
  expect(suggestOutfit([a, b], [a, b], brief, []).message).toContain('Unlock')
})
test('layering uses garment bulk in either order and respects explicit roles', () => {
  const shirt = piece('Tops', 'Shirt')
  const hoodie = piece('Tops', 'Hoodie')
  const sweater = piece('Tops', 'Sweater')
  const lightCoat = piece('Outerwear', 'Blazer', { Layering: 'Room for a light top' })
  const cardigan = piece('Outerwear', 'Cardigan')
  for (const [a, b] of [
    [hoodie, sweater],
    [hoodie, piece('Outerwear', 'Blazer')],
    [piece('Clothing', 'Suit'), piece('Outerwear', 'Blazer', { Layering: 'Room for knitwear' })],
    [hoodie, lightCoat],
    [sweater, coat],
    [cardigan, piece('Tops', 'Cardigan', { 'Fabric weight': 'Light' })],
    [shirt, piece('Tops', 'Sweater', { 'Layer role': 'Base layer' })],
    [sweater, piece('Tops', 'Blouse', { Fit: 'Relaxed' })],
    [hoodie, piece('Tops', 'T-shirt', { 'Fabric weight': 'Heavy' })],
  ]) {
    expect(conflicts(a, b)).toBe(true)
    expect(conflicts(b, a)).toBe(true)
  }
  for (const [a, b] of [
    [shirt, sweater],
    [shirt, lightCoat],
    [hoodie, jacket],
    [sweater, piece('Outerwear', 'Blazer', { Layering: 'Room for knitwear' })],
    [cardigan, shirt],
    [piece('Tops', 'Knitwear', { 'Fabric weight': 'Light' }), sweater],
  ]) {
    expect(conflicts(a, b)).toBe(false)
    expect(conflicts(b, a)).toBe(false)
  }
})

test.each(['Knee', 'Over knee'])('%s boots exclude pants and loose leggings', (height) => {
  const flats = piece('Shoes', 'Flats')
  const skirt = piece('Bottoms', 'Skirt')
  const tall = piece('Shoes', 'Boots', { 'Shaft height': height })
  const fitted = piece('Bottoms', 'Leggings', { Silhouette: 'Bodycon' })
  const pants = [
    piece('Bottoms', 'Trousers', { Silhouette: 'Straight' }),
    piece('Bottoms', 'Jeans', { Silhouette: 'Wide' }),
    piece('Bottoms', 'Sweatpants'),
    piece('Bottoms', 'Culottes'),
    piece('Dresses & one-pieces', 'Jumpsuit'),
    piece('Bottoms', 'Leggings'),
    piece('Bottoms', 'Leggings', { Silhouette: 'Slim' }),
  ]
  for (const p of pants) {
    expect(conflicts(tall, p)).toBe(true)
    expect(conflicts(p, tall)).toBe(true)
    expect(conflicts(piece('Shoes', 'Boots', { 'Shaft height': 'Mid calf' }), p)).toBe(false)
  }
  for (const p of [skirt, fitted, piece('Hosiery', 'Tights'), piece('Dresses & one-pieces', 'Dress')])
    expect(conflicts(tall, p)).toBe(false)
  expect(suggestOutfit([...pants, fitted], [tall], defaultBrief, []).pieces).toContain(fitted)
  expect(suggestOutfit([tall, flats], [pants[0]], defaultBrief, []).pieces).toContain(flats)
})
