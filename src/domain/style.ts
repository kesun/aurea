import { attributes, styleGuide } from './styleGuide.ts'
import { accessoryGroups } from './hairAccessories.ts'
import { hairCatalogue } from './hairstyles.ts'
// Shared catalogue vocabulary for the editor, wardrobe, hairstyle library and server.
export const styleTags = Object.keys(styleGuide.Aesthetics.options)
export const availability = Object.keys(styleGuide.Availability.options)
export const occasionFormality: Record<string, string[]> = {
  Everyday: ['Casual', 'Smart casual'],
  Work: ['Smart casual', 'Business'],
  Dinner: ['Smart casual', 'Cocktail', 'Formal'],
  Party: ['Casual', 'Cocktail'],
  Wedding: ['Cocktail', 'Formal', 'Black tie'],
  Gala: ['Formal', 'Black tie'],
  Travel: ['Casual', 'Smart casual'],
}
export const occasions = Object.keys(occasionFormality)
export function suitableOccasions(formality?: string, selected?: string[]) {
  return selected?.length
    ? selected
    : formality
      ? occasions.filter((o) => occasionFormality[o].includes(formality))
      : []
}
export const wearSeasons = ['Spring', 'Summer', 'Autumn', 'Winter'] as const
export const wardrobeTypes = {
  Tops: 'Top|Blouse|Bodysuit|Camisole|Cardigan|Crop top|Halter top|Hoodie|Knitwear|Polo|Shirt|Sweater|Sweatshirt|T-shirt|Tank top|Tunic|Turtleneck|Vest|Zip-up top',
  Bottoms: 'Culottes|Jeans|Leggings|Shorts|Skirt|Skort|Sweatpants|Trousers',
  'Dresses & one-pieces': 'Dress|Jumpsuit|Playsuit|Romper',
  Outerwear: 'Blazer|Cape|Cardigan|Coat|Jacket|Parka|Track jacket|Trench coat',
  Shoes: 'Boots|Flats|Heels|Loafers|Mary Janes|Platforms|Sandals|Slippers|Sneakers|Wedges',
  Bags: 'Backpack|Clutch|Crossbody|Handbag|Shoulder bag|Tote|Wallet',
  Jewellery: 'Anklet|Bracelet|Brooch|Earrings|Necklace|Pendant|Ring|Watch',
  'Hair accessories': Object.values(accessoryGroups).flat().join('|'),
  Headwear: 'Beanie|Beret|Bonnet|Cap|Fascinator|Hat|Veil',
  Hosiery: 'Leg warmers|Socks|Stockings|Tights',
  Belts: 'Chain belt|Corset belt|Hip belt|Waist belt',
  Scarves: 'Neck scarf|Shawl|Silk scarf|Winter scarf',
  Eyewear: 'Glasses|Sunglasses',
  Accessories: 'Detachable collar|Gloves|Tie',
  Clothing: 'Lingerie|Loungewear|Suit|Swimwear',
}
export const fashionTypes = Object.fromEntries(
  Object.entries(wardrobeTypes).map(([k, v]) => [k, [...v.split('|'), 'Other']]),
)
export const hairFlags = [
  'Favourite',
  'Learned',
  'Want to try',
  'Too difficult',
  'Uncomfortable',
  'Unsuitable',
]
export function validHairPrefs(p: unknown) {
  return (
    p &&
    typeof p === 'object' &&
    !Array.isArray(p) &&
    Object.entries(p).every(
      ([id, flags]) =>
        hairCatalogue.some((h) => String(h.id) === id) &&
        Array.isArray(flags) &&
        flags.length <= hairFlags.length &&
        flags.every((f) => hairFlags.includes(f)),
    )
  )
}
export const maxWardrobeColours = 5
export function validStyleData(p: StyleFields) {
  const a = p.attributes
  return (
    (p.archivedAt === undefined ||
      (!p.collection &&
        Number.isSafeInteger(p.archivedAt) &&
        p.archivedAt > 0 &&
        p.archivedAt <= 8640000000000000)) &&
    (p.uid === undefined || (typeof p.uid === 'string' && /^[a-f0-9]{32}$/.test(p.uid))) &&
    (p.aesthetics === undefined ||
      (Array.isArray(p.aesthetics) &&
        p.aesthetics.length <= styleTags.length &&
        p.aesthetics.every((t) => styleTags.includes(t)))) &&
    (p.aestheticWeights === undefined ||
      Object.keys(p.aestheticWeights).every((tag) => p.aesthetics?.includes(tag))) &&
    (p.colours === undefined ||
      (Array.isArray(p.colours) &&
        p.colours.length <= maxWardrobeColours &&
        p.colours.every((c) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c)))) &&
    (p.quantity === undefined ||
      (Number.isSafeInteger(p.quantity) && p.quantity >= 1 && p.quantity <= 999)) &&
    (p.wearState === undefined || availability.includes(p.wearState)) &&
    (a === undefined ||
      (a &&
        typeof a === 'object' &&
        !Array.isArray(a) &&
        Object.entries(a).every(
          ([k, v]) =>
            Object.hasOwn(attributes, k) &&
            Object.hasOwn(attributes[k as keyof typeof attributes].options, v),
        )))
  )
}

export interface StyleFields {
  uid?: string
  collection?: string
  archivedAt?: number
  aesthetics?: string[]
  aestheticWeights?: Record<string, number>
  colours?: string[]
  quantity?: number
  wearState?: string
  attributes?: Record<string, string>
}

// Selected aesthetics default to full strength. Only intermediate positions need extra storage.
export function aestheticWeight(p: StyleFields, tag: string) {
  return p.aesthetics?.includes(tag) ? (p.aestheticWeights?.[tag] ?? 1) : 0
}
export function aestheticMatch(p: StyleFields, matches: (tag: string) => boolean) {
  let best = 0
  for (const tag of p.aesthetics ?? []) {
    if (matches(tag)) best = Math.max(best, aestheticWeight(p, tag))
  }
  return best
}

export function selectedAesthetics(levels: Record<string, number>) {
  return styleTags.filter((tag) => levels[tag] > 0)
}

export type AttributeName = keyof typeof attributes
export const commonKeys: AttributeName[] = ['Formality', 'Visual prominence']
export const wearKeys: AttributeName[] = ['Pattern', 'Temperature', 'Intensity', 'Comfort', 'Warmth']
export function hasQuantity(kind: string) {
  return kind === 'Hair accessories'
}
export function specificKeys(kind: string, type: string): AttributeName[] {
  if (kind === 'Jewellery')
    return [
      'Hardware',
      ...(['Earrings', 'Necklace', 'Pendant'].includes(type) ? (['Jewellery length'] as const) : []),
      type === 'Earrings' ? 'Attachment' : 'Layer friendly',
    ]
  const fields: Record<string, AttributeName[]> = {
    Tops: [
      'Intended use',
      ...(type === 'Bodysuit' ? [] : (['Layer role'] as const)),
      'Fabric weight',
      'Stretch',
      'Neckline',
      'Sleeves',
      'Fit',
      'Length',
    ],
    Bottoms: ['Intended use', 'Fabric weight', 'Stretch', 'Rise', 'Silhouette', 'Length'],
    'Dresses & one-pieces': [
      'Intended use',
      'Fabric weight',
      'Stretch',
      'Neckline',
      'Sleeves',
      'Silhouette',
      'Length',
      'Volume',
    ],
    Outerwear: [
      'Neckline',
      'Sleeves',
      'Intended use',
      'Weather protection',
      'Fabric weight',
      'Length',
      'Fit',
      'Layering',
      'Hardware',
    ],
    Shoes: [
      'Intended use',
      'Weather protection',
      ...(type === 'Boots' ? (['Shaft height'] as const) : []),
      'Heel height',
      'Toe',
      'Hardware',
    ],
    Bags: ['Capacity', 'Carry', 'Weather protection', 'Hardware'],
    'Hair accessories': ['Attachment', 'Hold', 'Decoration', 'Hardware'],
    Headwear: ['Brim', 'Decoration'],
    Hosiery: ['Sock height', 'Coverage'],
    Belts: ['Width', 'Hardware'],
    Scarves: ['Width', 'Hair friendly'],
    Eyewear: ['Frame', 'Frame weight', 'Hardware'],
    Accessories: ['Hardware', 'Decoration'],
    Clothing: ['Neckline', 'Sleeves', 'Fabric weight', 'Stretch', 'Fit', 'Length'],
  }
  return fields[kind] ?? []
}

export function lengthOptions(kind: string, type: string): string[] {
  const tops = ['Cropped', 'Waist', 'Hip', 'Longline']
  const short = ['Mini', 'Above knee', 'Knee']
  const skirts = [...short, 'Midi', 'Ankle', 'Maxi', 'Full']
  const trousers = ['Cropped', 'Ankle', 'Full']
  switch (kind) {
    case 'Tops':
      return tops
    case 'Outerwear':
      return ['Blazer', 'Cardigan', 'Jacket', 'Track jacket'].includes(type)
        ? tops
        : [...tops, 'Above knee', 'Knee', 'Midi', 'Ankle', 'Full']
    case 'Bottoms':
      if (type === 'Skirt') return skirts
      if (type === 'Shorts' || type === 'Skort') return short
      if (type === 'Culottes') return ['Knee', 'Midi', 'Ankle', 'Full']
      if (type === 'Other' || !type) return ['Cropped', ...skirts]
      return trousers
    case 'Dresses & one-pieces':
      if (type === 'Romper' || type === 'Playsuit') return short
      if (type === 'Jumpsuit') return trousers
      return type === 'Dress' ? skirts : ['Cropped', ...skirts]
    default:
      return Object.keys(styleGuide.Length.options)
  }
}
