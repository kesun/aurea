import { z } from 'zod'
import { formatMaterials } from '../domain/materials.ts'
import { clearFormat, falseLashes } from '../domain/products.ts'
import { occasions, fashionTypes, validHairPrefs, validStyleData } from '../domain/style.ts'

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
const hex = z.string().regex(/^#[0-9a-f]{6}$/i)
const shadeSchema = z.strictObject({
  uid,
  raw: hex.optional(),
  area: z.number().positive().max(0.13).optional(),
  manual: z.boolean().optional(),
  n: z.string(),
  c: hex,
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
  falseLashes,
  'Concealer',
  'Setting & Finishing',
  'Other',
])
const text = z.string().optional()
export const photoMaxEdge = 1400
export const jpeg = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/
const photoSchema = z.strictObject({
  position: z.int().min(-1),
  src: z.string().refine((s) => /^\/photo\/[0-9a-f]{64}$/.test(s) || jpeg.test(s)),
  cardRotated: z.literal(true).optional(),
  whiteRef: hex.nullish(),
})
export type ProductPhoto = z.infer<typeof photoSchema>
export const coverOf = (p: { photos: ProductPhoto[] }) =>
  p.photos[0]?.position === -1 ? p.photos[0].src : ''
export const cardPhoto = (p: Item) => (p.collection === 'fashion' ? coverOf(p) : p.photos[0]?.src)
export const interiors = (p: { photos: ProductPhoto[] }) => p.photos.filter((t) => t.position >= 0)
export const captureSchema = z.strictObject({
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  report: z.string().trim().min(1).max(32000),
  alias: z.string().max(120).optional(),
  grams: z.number().positive().optional(),
  ml: z.number().positive().optional(),
  uncertain: z.boolean(),
})
const base = z.strictObject({
  capture: captureSchema.optional(),
  uid,
  placeOrder: z.int().nonnegative().optional(),
  brand: z.string(),
  name: text,
  place: z.string(),
  format: text,
  detail: text,
  lashPlacement: z.enum(['Upper', 'Lower']).optional(),
  series: text,
  colourLabel: text,
  photos: z
    .array(photoSchema)
    .refine((photos) =>
      photos.every((photo, i) => photo.position === i - (photos[0].position === -1 ? 1 : 0)),
    ),
  shades: z.array(shadeSchema),
  archivedAt: z.int().positive().optional(),
  setAside: z.boolean().optional(),
  backupCount: z.int().nonnegative().optional(),
  refillCount: z.int().nonnegative().optional(),
  colourless: z.literal(true).optional(),
  colourlessFinish: z
    .enum(['Matte', 'Satin', 'Pearlescent', 'Shimmer', 'Metallic', 'Glitter', 'Multichrome', 'Gloss'])
    .optional(),
  occasions: z
    .array(z.enum(occasions))
    .max(occasions.length)
    .refine((values) => new Set(values).size === values.length)
    .optional(),
  aesthetics: z.array(z.string()).optional(),
  aestheticWeights: z.record(z.string(), z.number().gt(0).lt(1)).optional(),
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
  colourSamples: z
    .array(
      z
        .strictObject({
          tier: z.int().min(-1),
          area: shadeSchema.shape.area,
          manual: shadeSchema.shape.manual,
          point: z.tuple([z.int().nonnegative(), z.int().nonnegative()]),
          raw: hex,
        })
        .nullable(),
    )
    .optional(),
  kind: z.string().refine((k) => Object.hasOwn(fashionTypes, k)),
  size: z.string(),
  material: z.string().transform(formatMaterials),
  setId: uid.optional(),
  setName: z
    .string()
    .max(80)
    .refine((s) => !!s.trim())
    .optional(),
  seasons: z
    .array(z.enum(['Spring', 'Summer', 'Autumn', 'Winter']))
    .refine((v) => new Set(v).size === v.length),
})
const fields = z.union([makeup, fragrance, wardrobe])
function validItem(p: z.infer<typeof fields>, draft: boolean) {
  if (new Set(p.shades.map((s) => s.uid)).size !== p.shades.length) return false
  const count = p.photos.length - Number(!!coverOf(p))
  if (p.kind === 'Fragrances' && count) return false
  if (
    p.collection === 'fashion' &&
    p.colourSamples &&
    (p.colourSamples.length !== p.colours?.length ||
      p.colourSamples.some((s) => s && (s.tier >= count || (s.tier === -1 && !coverOf(p)))))
  )
    return false
  if (p.shades.some((s) => s.point && ((s.tier ?? 0) >= count || (!s.manual && !s.raw)))) return false
  if (
    p.kind === 'Eyebrow' &&
    (p.format === 'Gel' || p.format === 'Palette' || (p.format === 'Powder' && p.shades.length > 1))
  )
    return false
  if (!validStyleData(p) || (p.colourlessFinish && !p.colourless)) return false
  if (p.collection === 'fashion')
    return (
      !p.shades.length &&
      !p.colourless &&
      !!p.setId === !!p.setName &&
      p.detail === undefined &&
      (!p.format || fashionTypes[p.kind].includes(p.format))
    )
  if (p.kind === 'Fragrances') return !p.shades.length && !p.colourless
  if (p.kind === falseLashes) return !p.colourless
  if (p.colourless) return !p.shades.length
  return (draft || p.shades.length > 0) && !clearFormat(p.kind, p.format)
}
export const itemSchema = fields.refine((p) => validItem(p, false))
export const inboxItemSchema = fields.refine((p) => !p.archivedAt && validItem(p, true))
export const inboxSchema = z.array(inboxItemSchema)
export type Item = z.infer<typeof itemSchema>
export type HairPrefs = Record<string, string[]>
const swatch = z.object({
  key: z.string(),
  kind: category,
  name: z.string(),
  place: z.string(),
  format: z.string(),
  finish: z.string(),
  c: hex.nullable(),
  surface: text,
  productKey: text,
  purpose: text,
  effect: text,
  role: text,
  style: text,
  detail: text,
  label: text,
})
export const makeupDraftSchema = z.array(
  swatch.extend({
    clearBrow: swatch.optional(),
    clearFinish: swatch.optional(),
    weight: z.number().nonnegative().optional(),
    scentKey: text,
    shine: z.boolean().optional(),
    lightness: z.number().optional(),
    checkDepth: z.boolean().optional(),
  }),
)
export const atelierSections = ['makeup', 'outfit', 'hair', 'fragrance'] as const
export const draftSchema = z.array(z.object({ uid: z.string(), locked: z.boolean() }))
export const canvasSchema = z.object({
  makeup: makeupDraftSchema,
  outfit: draftSchema,
  hair: z.number().int().nullable(),
  fragrance: z.string(),
  locks: z.array(z.enum(atelierSections)),
})
export const lookbookSchema = z
  .array(
    z.strictObject({
      id: z.string().min(1),
      name: z.string().trim().min(1),
      look: canvasSchema,
    }),
  )
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length)
export type LookbookEntries = z.infer<typeof lookbookSchema>
export const lookbookWriteSchema = z.strictObject({ rev: z.int().nonnegative(), lookbook: lookbookSchema })
export const collectionSchema = z
  .object({
    inbox: inboxSchema.optional(),
    lookbook: lookbookSchema.optional(),
    rev: z.int().nonnegative(),
    items: z.array(itemSchema),
    hairPrefs: z.custom<HairPrefs>(validHairPrefs).optional(),
  })
  .refine(({ items, inbox = [] }) => {
    const ids = new Set(inbox.map((p) => p.uid)),
      sets = new Map<string, string>()
    if (ids.size !== inbox.length) return false
    for (const p of items) {
      if (ids.has(p.uid)) return false
      ids.add(p.uid)
      if (p.collection === 'fashion' && p.setId && p.setName) {
        if (sets.has(p.setId) && sets.get(p.setId) !== p.setName) return false
        sets.set(p.setId, p.setName)
      }
    }
    return true
  })
export const todaySchema = makeupDraftSchema.min(1).nullable()
export type Today = z.infer<typeof todaySchema>
export const todayWriteSchema = z.strictObject({ rev: collectionSchema.shape.rev, today: todaySchema })
export const protocol = '8'
export const inventorySchema = collectionSchema
  .safeExtend({
    generation: z.uuid(),
    today: todaySchema.optional(),
    itemRevisions: z.record(uid, z.int().nonnegative()),
    hairPrefs: z.custom<HairPrefs>(validHairPrefs),
  })
  .refine((data) =>
    data.items.every(
      (item) => data.itemRevisions[item.uid] !== undefined && data.itemRevisions[item.uid] <= data.rev,
    ),
  )
export type Collection = z.infer<typeof collectionSchema>
export type Inventory = z.infer<typeof inventorySchema>
export function readBackup(value: unknown) {
  const backup = z
    .strictObject({
      aurea: z.literal(2),
      inbox: inboxSchema.optional(),
      lookbook: lookbookSchema.optional(),
      items: z.array(itemSchema),
      hairPrefs: z.custom<HairPrefs>(validHairPrefs),
    })
    .parse(value)
  const result = collectionSchema.parse({
    rev: 0,
    inbox: backup.inbox,
    items: backup.items,
    hairPrefs: backup.hairPrefs,
  })
  if (
    !backup.inbox?.length &&
    !backup.lookbook?.length &&
    !result.items.length &&
    !Object.keys(backup.hairPrefs).length
  )
    throw Error('Empty backup')
  for (const item of [...result.items, ...(result.inbox ?? [])]) {
    if (item.photos.some((photo) => !jpeg.test(photo.src))) throw Error('Invalid backup photo')
  }
  return { inbox: result.inbox, items: result.items, hairPrefs: backup.hairPrefs, lookbook: backup.lookbook }
}
