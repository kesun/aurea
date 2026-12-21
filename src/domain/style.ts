import { hairCatalogue, scrunchieTypes } from './hairstyles.ts'
// Shared catalogue vocabulary for the editor, wardrobe, hairstyle library and server.
export const styleTags = [
  'Academia',
  'Balletcore',
  'Bohemian',
  'Bold',
  'Coquette',
  'Cottagecore',
  'Edgy',
  'Elegant',
  'Fairytale',
  'Goth',
  'Minimalist',
  'Natural',
  'Parisian',
  'Preppy',
  'Princess',
  'Romantic',
  'Soft glam',
  'Streetwear',
  'Vintage',
  'Y2K',
]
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
export const wardrobeTypes = {
  Tops: 'Top|Knitwear|Blouse|Camisole|Crop top|Halter top|Polo|Shirt|Sweater|T-shirt|Tank top|Tunic|Turtleneck|Vest',
  Bottoms: 'Culottes|Jeans|Leggings|Shorts|Skirt|Skort|Trousers',
  'Dresses & one-pieces': 'Dress|Jumpsuit|Playsuit|Romper',
  Outerwear: 'Blazer|Cape|Cardigan|Coat|Jacket|Parka|Trench coat',
  Shoes: 'Boots|Flats|Heels|Loafers|Mary Janes|Platforms|Sandals|Slippers|Sneakers|Wedges',
  Bags: 'Backpack|Clutch|Crossbody|Handbag|Shoulder bag|Tote|Wallet',
  Jewellery: 'Anklet|Bracelet|Brooch|Earrings|Necklace|Pendant|Ring|Watch',
  'Hair accessories': `Banana clip|Barrette|Bobby pin|Bow|Butterfly clip|Claw clip|Comb|Elastic|Flower clip|Hair cuff|Hair stick|Hairpin|Headband|Mini clip|Pearl pin|Ribbon|Scarf|${scrunchieTypes.join('|')}|Snap clip|U-pin`,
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
export const attributeOptions = {
  'Weather protection': 'Dry only|Water resistant|Waterproof',
  'Fabric weight': 'Light|Medium|Heavy',
  Stretch: 'None|Some|High',
  'Shaft height': 'Ankle|Mid calf|Knee|Over knee',
  Formality: 'Casual|Smart casual|Business|Cocktail|Formal|Black tie',
  'Visual prominence': 'Subtle|Moderate|Statement',
  Pattern: 'Solid|Floral|Lace|Check|Stripe|Polka dot|Animal|Graphic|Abstract|Other',
  Warmth: 'Very light|Light|Medium|Warm|Very warm',
  Comfort: 'Low|Medium|High',
  Temperature: 'Cool|Neutral|Warm',
  Intensity: 'Muted|Moderate|Vibrant',
  Neckline: 'Boat|Collared|Crew|Halter|High|Off shoulder|Scoop|Square|Strapless|Sweetheart|V-neck|Wrap',
  Sleeves: 'Sleeveless|Short|Elbow|Three-quarter|Long',
  Fit: 'Fitted|Regular|Relaxed|Oversized',
  Length: 'Cropped|Waist|Hip|Longline|Mini|Above knee|Knee|Midi|Ankle|Maxi|Full',
  Silhouette:
    'A-line|Bodycon|Empire|Fit and flare|Flared|Mermaid|Pencil|Pleated|Sheath|Slim|Straight|Wide|Wrap',
  Volume: 'Slim|Moderate|Full',
  Rise: 'Low|Mid|High',
  Layering: 'Close fit|Room for a light top|Room for knitwear',
  'Heel height': 'Flat|Low|Mid|High|Very high',
  Toe: 'Almond|Open|Pointed|Round|Square',
  Capacity: 'Mini|Small|Medium|Large',
  Carry: 'Handheld|Shoulder|Crossbody|Back|Waist',
  Hardware: 'Gold|Silver|Rose gold|Bronze|Black|Mixed|None',
  Attachment: 'Clip|Comb|Elastic|Pin|Tie|Stick|Band|Clip-on|Hook|Post|Hoop|Other',
  Hold: 'Decorative|Small section|Full updo',
  Decoration: 'Bow|Butterfly|Crystal|Flower|Gold|Lace|Pearl|Plain|Ribbon|Silver|Other',
  'Jewellery length': 'Stud|Short drop|Long drop|Choker|Collarbone|Pendant|Long',
  'Layer friendly': 'Yes|No',
  Coverage: 'Sheer|Semi-sheer|Opaque',
  Frame: 'Cat eye|Oval|Rectangle|Round|Square|Other',
  'Frame weight': 'Fine|Medium|Bold',
  Width: 'Narrow|Medium|Wide',
  'Hair friendly': 'Yes|No',
  'Sock height': 'Ankle|Crew|Knee|Over knee|Full',
  Brim: 'None|Narrow|Wide',
}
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
    (p.colours === undefined ||
      (Array.isArray(p.colours) &&
        p.colours.length <= maxWardrobeColours &&
        p.colours.every((c) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c)))) &&
    (p.quantity === undefined ||
      (Number.isSafeInteger(p.quantity) && p.quantity >= 1 && p.quantity <= 999)) &&
    (p.wearState === undefined || ['Available', 'Set aside', 'In laundry'].includes(p.wearState)) &&
    (a === undefined ||
      (a &&
        typeof a === 'object' &&
        !Array.isArray(a) &&
        Object.entries(a).every(
          ([k, v]) =>
            Object.hasOwn(attributeOptions, k) &&
            attributeOptions[k as keyof typeof attributeOptions].split('|').includes(v),
        )))
  )
}

export interface StyleFields {
  uid?: string
  collection?: string
  archivedAt?: number
  aesthetics?: string[]
  colours?: string[]
  quantity?: number
  wearState?: string
  attributes?: Record<string, string>
}

export const commonKeys = ['Formality', 'Visual prominence']
export const wearKeys = ['Pattern', 'Temperature', 'Intensity', 'Comfort', 'Warmth']
export function hasQuantity(kind: string) {
  return kind === 'Hair accessories'
}
export function specificKeys(kind: string, type: string) {
  if (kind === 'Jewellery')
    return [
      'Hardware',
      ...(['Earrings', 'Necklace', 'Pendant'].includes(type) ? ['Jewellery length'] : []),
      ...(type === 'Earrings' ? ['Attachment'] : ['Layer friendly']),
    ]
  return (
    {
      Tops: ['Fabric weight', 'Stretch', 'Neckline', 'Sleeves', 'Fit', 'Length'],
      Bottoms: ['Fabric weight', 'Stretch', 'Rise', 'Silhouette', 'Length'],
      'Dresses & one-pieces': [
        'Fabric weight',
        'Stretch',
        'Neckline',
        'Sleeves',
        'Silhouette',
        'Length',
        'Volume',
      ],
      Outerwear: ['Weather protection', 'Fabric weight', 'Length', 'Fit', 'Layering', 'Hardware'],
      Shoes: [
        'Weather protection',
        ...(type === 'Boots' ? ['Shaft height'] : []),
        'Heel height',
        'Toe',
        'Hardware',
      ],
      Bags: ['Capacity', 'Carry', 'Hardware'],
      'Hair accessories': ['Attachment', 'Hold', 'Decoration', 'Hardware'],
      Headwear: ['Brim', 'Decoration'],
      Hosiery: ['Sock height', 'Coverage'],
      Belts: ['Width', 'Hardware'],
      Scarves: ['Width', 'Hair friendly'],
      Eyewear: ['Frame', 'Frame weight', 'Hardware'],
      Accessories: ['Hardware', 'Decoration'],
      Clothing: ['Fabric weight', 'Stretch', 'Fit', 'Length'],
    }[kind] || []
  )
}
