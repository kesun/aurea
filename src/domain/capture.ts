import { parseReport } from './report.ts'
import { specificKeys, wearSeasons } from './style.ts'
import { attributes } from './styleGuide.ts'
import { classifyProduct, labelCatalog, measurements, parseLabel } from './label.ts'
import { identifyBrand, key, labelSeries, type BrandSource } from './brands.ts'
import { clearFormat } from './products.ts'
import { inboxItemSchema } from '../shared/inventory.ts'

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

export function captureDraft(
  report: string,
  src: string,
  digest: string,
  items: BrandSource[],
  fashionLabels?: string[],
  colours?: string[],
) {
  const parsed = parseReport(report)
  if (!parsed) return
  const { raw, translated, model } = parsed
  function field(k: string) {
    const v = model[k]
    return typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, 300) : ''
  }
  const lines = raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const fashion =
    fashionLabels !== undefined ||
    key(field('category')) === 'fashion' ||
    !!(field('clothing_size') || field('material_composition'))
  const text = raw + '\n' + translated
  const inferred = parseLabel(text, fashion, !fashion)
  const { alias, brand: matched } = identifyBrand(lines, field('brand'), items, fashion)
  const brand = matched || (fashion ? (inferred.brand ?? '') : '')
  const name = field('product_name') || inferred.name || ''
  const type = field('product_type')
  const concentration = fashion ? '' : field('fragrance_concentration')
  const classified = classifyProduct([type, concentration, name].join('\n'), fashion)
  const visual = fashion ? classifyProduct(field('visual_type'), true) : {}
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
    visual.kind ||
    (fashion ? 'Clothing' : 'Other')
  const forms: string[] = catalog[kind]
  const format =
    [concentration, type, classified.format, inferred.format, visual.format]
      .filter(Boolean)
      .map((v) => forms.find((f) => key(f) === key(v)))
      .find(Boolean) ?? ''
  const { ml, grams } = measurements(raw)
  const proposed = field('colour_or_shade_name_and_number')
  const colourLabel = fashion
    ? proposed || inferred.colourLabel
    : kind === 'Fragrances' || (kind === 'Face primer' && !proposed)
      ? ''
      : shadeFromLabel(raw, proposed)
  const series = labelSeries(brand, lines, field('series'), colourLabel)
  const details: Record<string, string> = {}
  if (fashion) {
    const available = specificKeys(kind, format)
    for (const [name, source] of [
      ['Pattern', 'pattern'],
      ['Sleeves', 'sleeve_length'],
      ['Neckline', 'neckline'],
    ] as const) {
      if (name !== 'Pattern' && !available.includes(name)) continue
      const value = key(field(source))
      const match = Object.keys(attributes[name].options).find((option) => key(option) === value)
      if (match) details[name] = match
    }
  }
  const suggested = Array.isArray(model.seasons)
    ? model.seasons.filter((s): s is string => typeof s === 'string').map((s) => key(s))
    : []
  const capture = {
    digest,
    report,
    alias,
    ml,
    grams,
    uncertain:
      !brand ||
      !field('product_name') ||
      kind === 'Other' ||
      (fashion && !format) ||
      !!(proposed && !colourLabel),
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
    photos: [{ position: -1, src }, ...(fashionLabels ?? []).map((src, position) => ({ src, position }))],
    shades: [],
    ...(fashion
      ? {
          collection: 'fashion',
          seasons: wearSeasons.filter((s) => suggested.includes(key(s))),
          ...(Object.keys(details).length && { attributes: details }),
          ...(colours?.length && { colours }),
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
