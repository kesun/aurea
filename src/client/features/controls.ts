import { styleTags, hairFlags } from '../../domain/style.ts'
import type { PanList } from './types.ts'
import { reflectiveFinishes } from '../../engines/makeup.ts'
import {
  browDefinition,
  browStyling,
  lashBase,
  lashCurl,
  lashTop,
  lashMulti,
  settingKind,
} from '../../domain/products.ts'

type Elements = {
  siteIcon: HTMLLinkElement
  hairQuantity: HTMLInputElement
  wearState: HTMLSelectElement
  back: HTMLElementTagNameMap['dialog']
  enableOffline: HTMLElementTagNameMap['button']
  download: HTMLElementTagNameMap['button']
  importBackup: HTMLElementTagNameMap['label']
  upload: HTMLElementTagNameMap['input']
  batchDialog: HTMLElementTagNameMap['dialog']
  batchForm: HTMLElementTagNameMap['form']
  batchTitle: HTMLElementTagNameMap['h2']
  batchClose: HTMLElementTagNameMap['button']
  batchHint: HTMLElementTagNameMap['p']
  batchFields: HTMLElementTagNameMap['div']
  batchChanges: HTMLElementTagNameMap['small']
  batchApply: HTMLElementTagNameMap['button']
  browse: HTMLElementTagNameMap['div']
  count: HTMLElementTagNameMap['span']
  filterToggle: HTMLElementTagNameMap['button']
  activeFilters: HTMLElementTagNameMap['span']
  clearFilters: HTMLElementTagNameMap['button']
  collectionStats: HTMLElementTagNameMap['button']
  viewTools: HTMLElementTagNameMap['div']
  selectItems: HTMLElementTagNameMap['button']
  galleryToggle: HTMLElementTagNameMap['button']
  filterPanel: HTMLElementTagNameMap['section']
  query: HTMLElementTagNameMap['input']
  reset: HTMLElementTagNameMap['button']
  sortOrder: HTMLElementTagNameMap['select']
  brandFilter: HTMLElementTagNameMap['select']
  setFilter: HTMLElementTagNameMap['select']
  seriesFilter: HTMLElementTagNameMap['select']
  category: HTMLElementTagNameMap['select']
  finish: HTMLElementTagNameMap['select']
  seasonFilter: HTMLElementTagNameMap['select']
  scentFilter: HTMLElementTagNameMap['select']
  placeFilter: HTMLElementTagNameMap['select']
  aestheticFilter: HTMLElementTagNameMap['select']
  wearFilter: HTMLElementTagNameMap['select']
  availabilityFilter: HTMLElementTagNameMap['select']
  tones: HTMLElementTagNameMap['div']
  batchBar: HTMLElementTagNameMap['div']
  batchCount: HTMLElementTagNameMap['span']
  batchAll: HTMLElementTagNameMap['button']
  batchClear: HTMLElementTagNameMap['button']
  batchCancel: HTMLElementTagNameMap['button']
  batchDelete: HTMLElementTagNameMap['button']
  batchEdit: HTMLElementTagNameMap['button']
  grid: HTMLElementTagNameMap['section']
  editor: HTMLElementTagNameMap['dialog']
  product: HTMLElementTagNameMap['form']
  heading: HTMLElementTagNameMap['h2']
  editorBody: HTMLElementTagNameMap['div']
  brand: HTMLElementTagNameMap['input']
  brandList: HTMLElementTagNameMap['div']
  seriesField: HTMLElementTagNameMap['div']
  series: HTMLElementTagNameMap['input']
  seriesList: HTMLElementTagNameMap['div']
  itemNameLabel: HTMLElementTagNameMap['label']
  name: HTMLElementTagNameMap['input']
  nameList: HTMLElementTagNameMap['div']
  colourField: HTMLElementTagNameMap['div']
  colourLabel: HTMLElementTagNameMap['input']
  colourLabelList: HTMLElementTagNameMap['div']
  kind: HTMLElementTagNameMap['select']
  place: HTMLElementTagNameMap['input']
  placeList: HTMLElementTagNameMap['div']
  detailsRow: HTMLElementTagNameMap['div']
  formatName: HTMLElementTagNameMap['span']
  format: HTMLElementTagNameMap['select']
  detailField: HTMLElementTagNameMap['label']
  detailName: HTMLElementTagNameMap['span']
  detail: HTMLElementTagNameMap['select']
  scentPicker: HTMLElementTagNameMap['div']
  scentLabel: HTMLElementTagNameMap['span']
  scentMenu: HTMLElementTagNameMap['details']
  scentSummary: HTMLElementTagNameMap['span']
  scentChoices: HTMLElementTagNameMap['div']
  fashionFields: HTMLElementTagNameMap['div']
  itemSize: HTMLElementTagNameMap['input']
  material: HTMLElementTagNameMap['input']
  wardrobeOptions: HTMLElementTagNameMap['section']
  wearSeasons: HTMLElementTagNameMap['fieldset']
  seasonChoices: HTMLElementTagNameMap['div']
  setDetails: HTMLElementTagNameMap['details']
  setCaption: HTMLElementTagNameMap['span']
  setChoice: HTMLElementTagNameMap['select']
  setNameField: HTMLElementTagNameMap['label']
  setNameLabel: HTMLElementTagNameMap['span']
  setName: HTMLElementTagNameMap['input']
  relatedPieces: HTMLElementTagNameMap['div']
  addPiece: HTMLElementTagNameMap['button']
  styleEditor: HTMLElementTagNameMap['details']
  tagCount: HTMLElementTagNameMap['small']
  tagPicker: HTMLElementTagNameMap['details']
  styleTags: HTMLElementTagNameMap['div']
  styleCommon: HTMLElementTagNameMap['div']
  garmentDetails: HTMLElementTagNameMap['div']
  colourPicks: HTMLElementTagNameMap['div']
  wearFields: HTMLElementTagNameMap['div']
  cutFields: HTMLElementTagNameMap['div']
  scentFields: HTMLElementTagNameMap['fieldset']
  volume: HTMLElementTagNameMap['input']
  remaining: HTMLElementTagNameMap['input']
  topNotes: HTMLElementTagNameMap['input']
  heartNotes: HTMLElementTagNameMap['input']
  baseNotes: HTMLElementTagNameMap['input']
  clearField: HTMLElementTagNameMap['label']
  colourless: HTMLElementTagNameMap['input']
  clearSample: HTMLElementTagNameMap['i']
  clearOptions: HTMLElementTagNameMap['div']
  clearTexture: HTMLElementTagNameMap['select']
  clearHelp: HTMLElementTagNameMap['details']
  pauseField: HTMLElementTagNameMap['label']
  setAside: HTMLElementTagNameMap['input']
  stock: HTMLElementTagNameMap['details']
  stockSummary: HTMLElementTagNameMap['span']
  backupCount: HTMLElementTagNameMap['input']
  refillCount: HTMLElementTagNameMap['input']
  usedField: HTMLElementTagNameMap['div']
  usedUp: HTMLElementTagNameMap['input']
  usedHelp: HTMLElementTagNameMap['small']
  productPhotos: HTMLElementTagNameMap['div']
  categoryHelp: HTMLElementTagNameMap['small']
  caseAdd: HTMLElementTagNameMap['label']
  coverText: HTMLElementTagNameMap['span']
  outside: HTMLElementTagNameMap['input']
  insideAdd: HTMLElementTagNameMap['label']
  interiorText: HTMLElementTagNameMap['span']
  inside: HTMLElementTagNameMap['input']
  preview: HTMLElementTagNameMap['div']
  makeupTools: HTMLElementTagNameMap['div']
  tiers: HTMLElementTagNameMap['div']
  wb: HTMLElementTagNameMap['section']
  lumina: HTMLElementTagNameMap['button']
  wbStart: HTMLElementTagNameMap['button']
  wbClear: HTMLElementTagNameMap['button']
  compare: HTMLElementTagNameMap['button']
  wbApply: HTMLElementTagNameMap['button']
  wbCancel: HTMLElementTagNameMap['button']
  wbInfo: HTMLElementTagNameMap['p']
  photoTools: HTMLElementTagNameMap['div']
  autoPans: HTMLElementTagNameMap['button']
  gridPans: HTMLElementTagNameMap['button']
  sampleAgain: HTMLElementTagNameMap['button']
  newPan: HTMLElementTagNameMap['button']
  tip: HTMLElementTagNameMap['p']
  photo: HTMLElementTagNameMap['canvas']
  panMatches: HTMLElementTagNameMap['div']
  picker: HTMLElementTagNameMap['section']
  pickName: HTMLElementTagNameMap['b']
  area: HTMLElementTagNameMap['select']
  balanced: HTMLElementTagNameMap['button']
  direct: HTMLElementTagNameMap['button']
  quality: HTMLElementTagNameMap['small']
  shadeEdits: HTMLElementTagNameMap['div']
  finishHelp: HTMLElementTagNameMap['details']
  bulkFinish: HTMLElementTagNameMap['details']
  bulkScope: HTMLElementTagNameMap['select']
  tierScope: HTMLElementTagNameMap['option']
  bulkType: HTMLElementTagNameMap['select']
  bulkApply: HTMLElementTagNameMap['button']
  bulkNote: HTMLElementTagNameMap['small']
  entries: PanList
  more: HTMLElementTagNameMap['button']
  remove: HTMLElementTagNameMap['button']
  save: HTMLElementTagNameMap['button']
  saveNext: HTMLElementTagNameMap['button']
  hairDialog: HTMLElementTagNameMap['dialog']
  hairTitle: HTMLElementTagNameMap['h2']
  hairClose: HTMLElementTagNameMap['button']
  hairBody: HTMLElementTagNameMap['div']
  hairContents: HTMLElementTagNameMap['div']
  hairFlags: HTMLElementTagNameMap['div']
  saveHair: HTMLElementTagNameMap['button']
  hairCount: HTMLElementTagNameMap['p']
  hairGrid: HTMLElementTagNameMap['div']
  hairRoom: HTMLElementTagNameMap['section']
  hairToggle: HTMLElementTagNameMap['button']
  hairActive: HTMLElementTagNameMap['span']
  hairClear: HTMLElementTagNameMap['button']
  addHair: HTMLElementTagNameMap['button']
  hairPanel: HTMLElementTagNameMap['section']
  hairQuery: HTMLElementTagNameMap['input']
  hairReset: HTMLElementTagNameMap['button']
  hairLevel: HTMLElementTagNameMap['select']
  hairTime: HTMLElementTagNameMap['select']
  hairShape: HTMLElementTagNameMap['select']
  hairStyle: HTMLElementTagNameMap['select']
  hairFilter: HTMLElementTagNameMap['select']
  hairKit: HTMLElementTagNameMap['select']
  wordmark: HTMLElementTagNameMap['strong']
  beautyTab: HTMLElementTagNameMap['button']
  fashionTab: HTMLElementTagNameMap['button']
  hubbyMode: HTMLElementTagNameMap['button']
  data: HTMLElementTagNameMap['button']
  toTop: HTMLElementTagNameMap['button']
  add: HTMLElementTagNameMap['button']
  finishMetal: SVGElementTagNameMap['linearGradient']
  finishShimmer: SVGElementTagNameMap['symbol']
  finishMetallic: SVGElementTagNameMap['symbol']
  crystalTable: SVGElementTagNameMap['linearGradient']
  crystalFacet: SVGElementTagNameMap['linearGradient']
  clearCrystal: SVGElementTagNameMap['symbol']
  finishPrism: SVGElementTagNameMap['linearGradient']
  pearlLustre: SVGElementTagNameMap['radialGradient']
  finishPearlescent: SVGElementTagNameMap['symbol']
  finishMultichrome: SVGElementTagNameMap['symbol']
  finishGlitter: SVGElementTagNameMap['symbol']
  gold: SVGElementTagNameMap['linearGradient']
  opal: SVGElementTagNameMap['radialGradient']
  spark: SVGElementTagNameMap['path']
  diamondDivider: SVGElementTagNameMap['g']
  overview: HTMLElementTagNameMap['dialog']
  overviewTitle: HTMLElementTagNameMap['h2']
  summaryArchive: HTMLElementTagNameMap['button']
  overviewBody: HTMLElementTagNameMap['div']
  studio: HTMLElementTagNameMap['section']
  lookCount: HTMLElementTagNameMap['b']
  surprise: HTMLElementTagNameMap['button']
  evenLook: HTMLElementTagNameMap['button']
  undoLook: HTMLElementTagNameMap['button']
  clearLook: HTMLElementTagNameMap['button']
  styleChoices: HTMLElementTagNameMap['div']
  paletteRule: HTMLElementTagNameMap['label']
  onePalette: HTMLElementTagNameMap['input']
  lookStrip: HTMLElementTagNameMap['div']
  scentPair: HTMLElementTagNameMap['aside']
  lookGuide: HTMLElementTagNameMap['details']
  lookDetails: HTMLElementTagNameMap['details']
  prepList: HTMLElementTagNameMap['details']
  prepCount: HTMLElementTagNameMap['small']
  prepGroups: HTMLElementTagNameMap['div']
  lookList: HTMLElementTagNameMap['div']
  lookKinds: HTMLElementTagNameMap['div']
  lookQuery: HTMLElementTagNameMap['input']
  lookFamily: HTMLElementTagNameMap['select']
  lookChoices: HTMLElementTagNameMap['div']
  review: HTMLElementTagNameMap['dialog']
  reviewActions: HTMLElementTagNameMap['div']
  cancelScan: HTMLElementTagNameMap['button']
  retryScan: HTMLElementTagNameMap['button']
  retryGrid: HTMLElementTagNameMap['button']
  acceptPans: HTMLElementTagNameMap['button']
  reviewBody: HTMLElementTagNameMap['div']
  scanGrid: HTMLElementTagNameMap['div']
  gridRows: HTMLElementTagNameMap['input']
  gridCols: HTMLElementTagNameMap['input']
  scanHint: HTMLElementTagNameMap['p']
  reviewPhoto: HTMLElementTagNameMap['canvas']
  panSizes: HTMLElementTagNameMap['div']
  panSize: HTMLElementTagNameMap['input']
  dropPan: HTMLElementTagNameMap['button']
  scanFinishLabel: HTMLElementTagNameMap['label']
  scanFinish: HTMLElementTagNameMap['select']
  scanHelp: HTMLElementTagNameMap['details']
  scanChips: HTMLElementTagNameMap['div']
  setView: HTMLElementTagNameMap['dialog']
  setTitle: HTMLElementTagNameMap['h2']
  setPieces: HTMLElementTagNameMap['div']
  joinSet: HTMLElementTagNameMap['button']
  shadePhoto: HTMLElementTagNameMap['dialog']
  shadeCanvas: HTMLElementTagNameMap['canvas']
  usedArchive: HTMLElementTagNameMap['dialog']
  archiveTitle: HTMLElementTagNameMap['h2']
  archiveQuery: HTMLElementTagNameMap['input']
  archiveList: HTMLElementTagNameMap['div']
  beautyNav: HTMLElementTagNameMap['nav']
  collection: HTMLElementTagNameMap['button']
  collectionIcon: SVGElementTagNameMap['svg']
  library: HTMLElementTagNameMap['button']
  libraryIcon: SVGElementTagNameMap['svg']
  playground: HTMLElementTagNameMap['button']
  playgroundIcon: SVGElementTagNameMap['svg']
  leaf: SVGElementTagNameMap['path']
  pearlCluster: SVGElementTagNameMap['g']
  pendant: SVGElementTagNameMap['path']
  vine: SVGElementTagNameMap['g']
  viewGlyph: SVGElementTagNameMap['use']
  title: HTMLElementTagNameMap['h1']
  summary: HTMLElementTagNameMap['div']
}

export function $<K extends string>(id: K): K extends keyof Elements ? Elements[K] : HTMLInputElement {
  return document.getElementById(id)! as K extends keyof Elements ? Elements[K] : HTMLInputElement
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

export const finishes = [...Object.keys(finishEffects), 'Unknown']

export const opts = (a: string[]) => a.map((x) => '<option>' + x + '</option>').join('')

export const clearCrystal =
  '<svg viewBox="0 0 32 32" preserveAspectRatio="none" aria-hidden="true"><use href="#clearCrystal"/></svg>'

export const clearChip = (finish: string) =>
  '<i class="lookChip clearChip" role="img" aria-label="Clear / colourless" title="Clear / colourless">' +
  clearCrystal +
  finishIcon(finish) +
  '</i>'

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

export function alphabetical(values: Iterable<string>) {
  return [...values].sort((a, b) => Number(a === 'Other') - Number(b === 'Other') || byName(a, b))
}

export const categoryOptions = alphabetical(kinds)

export function finishIcon(finish: string) {
  if (!reflectiveFinishes.includes(finish)) return ''
  return (
    '<svg class="finishIcon" aria-hidden="true" viewBox="0 0 24 24" stroke="#744333" stroke-width="1.25" stroke-linejoin="round"><use href="#finish' +
    finish +
    '"/></svg>'
  )
}
