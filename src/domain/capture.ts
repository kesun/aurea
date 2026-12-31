import { labelCatalog, parseLabel } from './label.ts'
import { clearFormat } from './products.ts'
import { inboxItemSchema, type Item } from '../shared/inventory.ts'

const key = (s = '') => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')
const aliases = new Map(
  Object.entries({
    花知晓: 'Flower Knows',
    花西子: 'Florasis',
    完美日记: 'Perfect Diary',
    资生堂: 'Shiseido',
    資生堂: 'Shiseido',
    植村秀: 'Shu Uemura',
    珂润: 'Curél',
    キャンメイク: 'CANMAKE',
    롬앤: 'rom&nd',
  }),
)
function readModel(text: string) {
  try {
    const obj: unknown = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj as Record<string, unknown>
  } catch {
    /* Preserve the original report for review even if the model failed. */
  }
  return {}
}
function measurement(raw: string, pattern: RegExp) {
  const found = raw.match(pattern)
  const value = Number(found?.[1].replace(',', '.'))
  return value > 0 && Number.isFinite(value) ? value : undefined
}

function shadeFromLabel(raw: string, proposed: string) {
  const text = raw.split(/\b(?:made in|paris|new york|london|neuilly|distributed by)\b/i)[0]
  const match = text.match(
    /(?:^|\n)\s*(?:N[°º]|#)?\s*(\d{1,4})[ \t-]*\n?[ \t]*([\p{L}][\p{L} '’-]{1,50})[ \t]*(?=\n|$)/iu,
  )
  if (match && !/^(ml|grams?|oz|fl oz|net wt|made in.*|batch.*|lot.*|chanel)$/i.test(match[2].trim())) {
    const name = match[2].trim()
    return (
      match[1] +
      ' ' +
      (name === name.toUpperCase() ? name.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : name)
    )
  }
  if (/^\d{5,}$/.test(proposed) || (/^[a-z\d]{5,}$/i.test(proposed) && /\d/.test(proposed))) return ''
  return proposed && key(text).includes(key(proposed)) ? proposed : ''
}

export function captureDraft(report: string, src: string, digest: string, items: Item[]) {
  const sections = report
    .replace(/\r/g, '')
    .match(
      /^\s*ORIGINAL TEXT[ \t]*[:：]?\s*\n([\s\S]*?)\n\s*ENGLISH TRANSLATION[ \t]*[:：]?\s*\n([\s\S]*?)\n\s*FINAL JSON[ \t]*[:：]?\s*\n([\s\S]*)$/i,
    )
  if (!sections) return
  const raw = sections[1].normalize('NFKC').trim()
  const translated = sections[2].trim()
  const model = readModel(sections[3])
  function field(k: string) {
    const v = model[k]
    return typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, 300) : ''
  }
  const lines = raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const fashion =
    key(field('category')) === 'fashion' || !!(field('clothing_size') || field('material_composition'))
  const known = items.filter((p) => (p.collection === 'fashion') === fashion)
  const inferred = parseLabel(raw + '\n' + translated, fashion)
  const reported = field('brand')
  // Only reuse unambiguous spellings from finished items, never other unreviewed drafts.
  const alias =
    lines.find((line) => aliases.has(line) || known.some((p) => p.capture?.alias === line)) ||
    (reported && reported.length <= 120 && lines.includes(reported) ? reported : undefined)
  const confirmed = new Set(
    known.filter((p) => alias && p.capture?.alias === alias && p.brand).map((p) => p.brand),
  )
  const brand =
    (confirmed.size === 1 ? [...confirmed][0] : '') ||
    aliases.get(alias ?? '') ||
    known.find((p) => p.brand && lines.some((l) => key(l) === key(p.brand)))?.brand ||
    reported ||
    (lines.some((l) => key(l) === 'chanel') ? 'Chanel' : '')
  const name = field('product_name') || inferred.name || ''
  const type = field('product_type')
  const concentration = field('fragrance_concentration')
  const classified = parseLabel([type, concentration, name].join('\n'), fashion)
  const catalog = labelCatalog(fashion)
  const kind =
    Object.keys(catalog).find((k) => key(k) === key(type)) ||
    (!fashion && /^(perfume|fragrance|cologne)$/i.test(type) ? 'Fragrances' : '') ||
    (!fashion &&
    /\bprimer\b|妆前[霜乳]/i.test([type, name, raw].join(' ')) &&
    !/lash|mascara|eye/i.test(type + ' ' + name)
      ? 'Face primer'
      : '') ||
    classified.kind ||
    inferred.kind ||
    (fashion ? 'Clothing' : 'Other')
  const forms: string[] = catalog[kind]
  const format =
    [concentration, type, classified.format, inferred.format]
      .filter(Boolean)
      .map((v) => forms.find((f) => key(f) === key(v)))
      .find(Boolean) ?? ''
  const ml = measurement(raw, /(?:^|[^\p{L}\d.])(\d+(?:[.,]\d+)?)\s*(?:ml\b|毫升)/iu)
  const grams = measurement(raw, /(?:^|[^\p{L}\d.])(\d+(?:[.,]\d+)?)\s*(?:g\b|grams?\b|克)/iu)
  const proposed = field('colour_or_shade_name_and_number')
  const colourLabel = fashion
    ? proposed || inferred.colourLabel
    : kind === 'Fragrances' || (kind === 'Face primer' && !proposed)
      ? ''
      : shadeFromLabel(raw, proposed)
  let series = field('series')
  if (series && key(colourLabel).replace(/^\d+\s+/, '') === key(series)) series = ''
  if (brand === 'Flower Knows' && lines.includes('小天使系列')) series = 'Little Angel Collection'
  const capture = {
    digest,
    report,
    alias,
    ml,
    grams,
    uncertain: !brand || !field('product_name') || kind === 'Other' || !!(proposed && !colourLabel),
  }
  return inboxItemSchema.parse({
    uid: digest.slice(0, 32),
    brand,
    name,
    kind,
    format,
    colourLabel,
    place: '',
    capture,
    photos: [{ position: -1, src }],
    shades: [],
    ...(fashion
      ? {
          collection: 'fashion',
          seasons: [],
          size: field('clothing_size') || inferred.itemSize || '',
          material: field('material_composition') || inferred.material || '',
        }
      : {
          series,
          ...(clearFormat(kind, format) ? { colourless: true } : {}),
          ...(kind === 'Fragrances' && ml ? { volume: String(ml) } : {}),
        }),
  })
}
