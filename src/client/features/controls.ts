import {
  browDefinition,
  browStyling,
  falseLashes,
  lashBase,
  lashCurl,
  lashTop,
  lashMulti,
  settingKind,
} from '../../domain/products.ts'

export const lashStyles = {
  Natural: 'Short, fine lashes blend in with your own for subtle definition.',
  Wispy: 'Longer strands peek through shorter ones for a soft, feathery edge.',
  'Doll-eye': 'The longest lashes sit in the centre, making the eyes look rounder.',
  Foxy: 'Lashes get longer towards the outer corners for a lifted, elongated look.',
  Spiky: 'Distinct pointed groups with gaps between them create a bold, separated look.',
  Dramatic: 'Thick, densely packed lashes add full volume across the lash line.',
}

export const finishEffects = {
  Matte: 'Flat colour with no shine.',
  Satin: 'A subtle, silky sheen.',
  Pearlescent: 'A smooth, luminous glow like the surface of a pearl.',
  Shimmer: 'Fine, individually visible sparkles.',
  Metallic: 'An intense, foil-like reflection.',
  Glitter: 'Larger, distinct flecks of sparkle.',
  Multichrome: 'Colour shifts as the viewing angle changes.',
  Gloss: 'A wet, glassy shine.',
}

export const specs = {
  Eyeshadow: {
    forms: ['Palette', 'Pressed single', 'Loose powder', 'Cream', 'Liquid', 'Shadow stick'],
    detail: 'Colour payoff',
    values: ['Sheer', 'Buildable', 'Intense'],
  },
  Blush: {
    forms: ['Pressed powder', 'Palette', 'Loose powder', 'Cream', 'Liquid', 'Stick', 'Tint'],
    detail: 'Colour payoff',
    values: ['Sheer', 'Buildable', 'Intense'],
  },
  Lip: {
    forms: [
      'Lipstick',
      'Liquid lipstick',
      'Lip tint',
      'Lip gloss',
      'Lip liner',
      'Lip balm',
      'Lip oil',
      'Lip crayon',
    ],
    detail: 'Coverage',
    values: ['Sheer', 'Medium', 'Full'],
  },
  'Highlighter/Illuminator': {
    forms: ['Pressed powder', 'Palette', 'Loose powder', 'Cream', 'Liquid', 'Stick', 'Drops'],
    detail: 'Glow intensity',
    values: ['Subtle', 'Radiant', 'Intense'],
  },
  Contour: {
    forms: ['Pressed powder', 'Palette', 'Cream', 'Stick', 'Liquid'],
    detail: 'Undertone',
    values: ['Cool', 'Neutral', 'Warm', 'Olive'],
  },
  Eyebrow: {
    forms: [...browDefinition, ...browStyling],
    detail: 'Hold',
    values: ['None', 'Light', 'Medium', 'Strong'],
  },
  Mascara: {
    forms: [
      lashBase,
      lashCurl,
      'Regular mascara',
      'Tubing mascara',
      'Waterproof mascara',
      'Clear mascara',
      lashTop,
      lashMulti,
    ],
    detail: 'Effect',
    values: ['Curling', 'Defining', 'Lengthening', 'Lifting', 'Separating', 'Volumising'],
  },
  [falseLashes]: {
    forms: ['Strip lashes', 'Half lashes', 'Clusters', 'Individual lashes', 'Magnetic lashes'],
    detail: 'Lash style',
    values: Object.keys(lashStyles),
  },
  'Aegyo sal': {
    forms: [
      'Palette',
      'Dual-ended pencil',
      'Gel liner',
      'Highlighting stick',
      'Liquid glitter',
      'Pencil',
      'Powder',
      'Shadow liner',
    ],
    detail: 'Purpose',
    values: ['Brightening', 'Highlight & shadow', 'Shading', 'Sparkle'],
  },
  Eyeliner: {
    forms: [
      'Pencil',
      'Kohl',
      'Gel liner',
      'Gel pot',
      'Liquid',
      'Felt tip',
      'Brush tip',
      'Retractable pencil',
    ],
    detail: 'Wear',
    values: ['Regular', 'Water-resistant', 'Waterproof', 'Smudge-proof'],
  },
  Concealer: {
    forms: ['Liquid', 'Cream', 'Stick', 'Pot', 'Pencil', 'Pen', 'Serum', 'Palette'],
    detail: 'Coverage',
    values: ['Sheer', 'Light', 'Medium', 'Full'],
  },
  'Face primer': {
    forms: ['Balm', 'Cream', 'Gel', 'Liquid', 'Lotion', 'Mousse', 'Putty', 'Serum', 'Spray', 'Stick'],
    detail: 'Primer effect',
    values: [
      'Blurring',
      'Brightening',
      'Colour correcting',
      'Gripping',
      'Hydrating',
      'Illuminating',
      'Mattifying',
      'Pore minimising',
      'Smoothing',
    ],
  },
  Foundation: {
    forms: [
      'Liquid',
      'Cream',
      'Stick',
      'Cushion',
      'Loose powder',
      'Pressed powder',
      'Serum',
      'Skin tint',
      'Mousse',
    ],
    detail: 'Coverage',
    values: ['Sheer', 'Light', 'Medium', 'Full'],
  },
  [settingKind]: {
    forms: [
      'Loose powder',
      'Pressed powder',
      'Setting powder',
      'Finishing powder',
      'Setting spray',
      'Fixing spray',
      'Blotting powder',
    ],
    detail: 'Finish',
    values: ['Dewy', 'Matte', 'Natural', 'Radiant', 'Satin', 'Soft-focus'],
  },
  Fragrances: {
    forms: [
      'Extrait de Parfum',
      'Parfum',
      'Eau de Parfum',
      'Eau de Toilette',
      'Eau de Cologne',
      'Eau Fraiche',
      'Perfume oil',
      'Body mist',
      'Solid perfume',
    ],
    detail: 'Scent family',
    values: [
      'Floral',
      'Fruity',
      'Citrus',
      'Fresh',
      'Aquatic',
      'Green',
      'Aromatic',
      'Woody',
      'Amber',
      'Spicy',
      'Gourmand',
      'Musky',
      'Leather',
      'Chypre',
      'Caramel',
      'Honey',
      'Milky',
      'Powdery',
      'Rose',
      'Sweet',
      'Tea',
      'Vanilla',
      'Other',
    ],
  },
  Other: {
    forms: ['Palette', 'Powder', 'Cream', 'Liquid', 'Stick', 'Pencil', 'Other'],
    detail: 'Coverage',
    values: ['Sheer', 'Medium', 'Full'],
  },
}

export const kinds = Object.keys(specs)

export const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare
export const finishes = [...Object.keys(finishEffects), 'Unknown'].sort(byName)

export function alphabetical(values: Iterable<string>) {
  return [...values].sort((a, b) => Number(a === 'Other') - Number(b === 'Other') || byName(a, b))
}

export const categoryOptions = alphabetical(kinds)

for (const spec of Object.values(specs)) {
  spec.forms = alphabetical(spec.forms)
  if (['Scent family', 'Undertone', 'Wear'].includes(spec.detail)) spec.values = alphabetical(spec.values)
}
