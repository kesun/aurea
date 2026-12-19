import { z } from 'zod'
import { fashionTypes, validHairPrefs, validStyleData } from '../domain/style.ts'

const uid = z.string().regex(/^[a-f0-9]{32}$/)
const finish = z.enum([
  'Matte',
  'Pearlescent',
  'Shimmer',
  'Satin',
  'Gloss',
  'Metallic',
  'Multichrome',
  'Glitter',
  'Dewy',
  'Natural',
  'Radiant',
  'Soft-focus',
  'Unknown',
])
export const shadeSchema = z.looseObject({
  n: z.string(),
  c: z.string().regex(/^#[0-9a-f]{6}$/i),
  f: finish,
  point: z.tuple([z.number(), z.number()]).nullish(),
  tier: z.int().nonnegative().optional(),
})
export type Shade = z.infer<typeof shadeSchema>
const category = z.enum([
  'Aegyo sal',
  'Eyeshadow',
  'Blush',
  'Lip',
  'Highlighter/Illuminator',
  'Contour',
  'Eyebrow',
  'Eyeliner',
  'Face primer',
  'Foundation',
  'Mascara',
  'Concealer',
  'Setting & Finishing',
  'Other',
])
const text = z.string().optional()
const base = z.looseObject({
  uid: uid.optional(),
  brand: z.string(),
  name: text,
  place: z.string(),
  format: text,
  detail: text,
  series: text,
  colourLabel: text,
  cover: z.string(),
  openPhoto: z.string(),
  extraPhotos: z.array(z.looseObject({ src: z.string().min(1) })).optional(),
  shades: z.array(shadeSchema),
  archivedAt: z.int().positive().optional(),
  setAside: z.boolean().optional(),
  backupCount: z.int().nonnegative().optional(),
  refillCount: z.int().nonnegative().optional(),
  colourless: z.literal(true).optional(),
  colourlessFinish: z
    .enum(['Matte', 'Satin', 'Pearlescent', 'Shimmer', 'Metallic', 'Glitter', 'Multichrome', 'Gloss'])
    .optional(),
  aesthetics: z.array(z.string()).optional(),
  colours: z.array(z.string()).optional(),
  quantity: z.int().optional(),
  attributes: z.record(z.string(), z.string()).optional(),
  wearState: text,
})
const beauty = base.extend({ collection: z.undefined().optional() })
const fragrance = beauty.extend({
  kind: z.literal('Fragrances'),
  topNotes: text,
  heartNotes: text,
  baseNotes: text,
  volume: text.refine((s) => !s || (Number.isFinite(+s) && +s > 0)),
  remaining: text.refine((s) => !s || (Number.isInteger(+s) && +s >= 0 && +s <= 100)),
})
const makeup = beauty.extend({ kind: category })
const wardrobe = base.extend({
  collection: z.literal('fashion'),
  kind: z.string().refine((k) => Object.hasOwn(fashionTypes, k)),
  size: z.string(),
  material: z.string(),
  setId: uid.optional(),
  setName: z
    .string()
    .max(80)
    .refine((s) => !!s.trim())
    .optional(),
  seasons: z
    .array(z.enum(['Spring', 'Summer', 'Autumn', 'Winter']))
    .refine((v) => new Set(v).size === v.length)
    .optional(),
})
export const itemSchema = z.union([makeup, fragrance, wardrobe]).refine((p) => {
  if (!validStyleData(p) || (p.extraPhotos?.length && !p.openPhoto) || (p.colourlessFinish && !p.colourless))
    return false
  if (p.collection === 'fashion') return !p.shades.length && !p.colourless && !!p.setId === !!p.setName
  if (p.kind === 'Fragrances') return !p.shades.length && !p.colourless
  if (p.colourless || (p.kind === 'Eyebrow' && p.format === 'Clear gel')) return !p.shades.length
  return (
    p.shades.length > 0 ||
    p.kind === 'Mascara' ||
    p.kind === 'Setting & Finishing' ||
    (p.kind === 'Eyebrow' && p.format === 'Wax')
  )
})
export type Item = z.infer<typeof itemSchema>
export type HairPrefs = Record<string, string[]>
export const inventorySchema = z
  .object({
    rev: z.int().nonnegative(),
    itemRevisions: z.record(z.string(), z.int().nonnegative()).optional(),
    items: z.array(itemSchema),
    hairPrefs: z.custom<HairPrefs>(validHairPrefs).optional(),
  })
  .refine(({ items }) => {
    const ids = new Set<string>(),
      sets = new Map<string, string>()
    for (const p of items) {
      if (p.uid && ids.has(p.uid)) return false
      if (p.uid) ids.add(p.uid)
      if (p.collection === 'fashion' && p.setId && p.setName) {
        if (sets.has(p.setId) && sets.get(p.setId) !== p.setName) return false
        sets.set(p.setId, p.setName)
      }
    }
    return true
  })
export type Inventory = z.infer<typeof inventorySchema>
export const jpeg = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/
export function readBackup(value: unknown) {
  if (!value || typeof value !== 'object' || !('items' in value)) throw Error('Invalid backup')
  const fields = Object.keys(value).filter((k) => k !== 'items' && k !== 'hairPrefs')
  const version =
    'aurea' in value ? value.aurea : fields.length === 1 ? Reflect.get(value, fields[0]) : undefined
  if (version !== 1) throw Error('Unsupported backup')
  const hairPrefs = 'hairPrefs' in value ? value.hairPrefs : {}
  const result = inventorySchema.parse({ rev: 0, items: value.items, hairPrefs })
  if (!result.items.length && !Object.keys(hairPrefs ?? {}).length) throw Error('Empty backup')
  for (const item of result.items) {
    const images = [item.cover, item.openPhoto, ...(item.extraPhotos || []).map((p) => p.src)]
    if (images.some((image) => image && !jpeg.test(image))) throw Error('Invalid backup photo')
  }
  return { items: result.items, hairPrefs: result.hairPrefs ?? {} }
}
