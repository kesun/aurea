import { fashionTypes } from './style.ts'
import { specs } from './controls.ts'

export const fieldNames = {
  brand: 'Brand',
  series: 'Series',
  name: 'Name',
  colourLabel: 'Colour / shade',
  itemSize: 'Size',
  material: 'Material',
  volume: 'Volume (ml)',
  kind: 'Category',
  format: 'Type',
}
type Fields = Partial<Record<keyof typeof fieldNames, string>>

function words(s: string) {
  return (
    ' ' +
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim() +
    ' '
  )
}
const beautyTypes = Object.fromEntries(Object.entries(specs).map(([k, v]) => [k, v.forms]))
export function labelCatalog(fashion: boolean): Record<string, string[]> {
  return fashion ? fashionTypes : beautyTypes
}

function measurement(raw: string, pattern: RegExp) {
  const found = raw.match(pattern)
  const value = Number(found?.[1].replace(',', '.'))
  return value > 0 && Number.isFinite(value) ? value : undefined
}

export function measurements(raw: string) {
  const ml = measurement(raw, /(?:^|[^\p{L}\d.])(\d+(?:[.,]\d+)?)\s*(?:ml\b|毫升)/iu)
  const grams = measurement(raw, /(?:^|[^\p{L}\d.])(\d+(?:[.,]\d+)?)\s*(?:g\b|grams?\b|克)/iu)
  return { ml, grams }
}
export function classifyProduct(text: string, fashion: boolean) {
  const source = words(text)
  const result: Fields = {}
  const catalog = labelCatalog(fashion)
  const kinds = Object.keys(catalog).filter((k) => k !== 'Other' && source.includes(words(k)))
  const forms = Object.entries(catalog)
    .flatMap(([kind, values]) =>
      (values as string[])
        .filter((f) => f !== 'Other' && source.includes(words(f)))
        .map((format) => ({ kind, format })),
    )
    .sort((a, b) => b.format.length - a.format.length)
  const best = forms.filter((f) => !kinds.length || kinds.includes(f.kind))
  if (best.length && !best.some((f) => f.kind !== best[0].kind && f.format.length === best[0].format.length))
    Object.assign(result, best[0])
  else if (kinds.length === 1) result.kind = kinds[0]
  return result
}
export function parseLabel(text: string, fashion: boolean, inferNames = true): Fields {
  const result: Fields = {}
  const free: string[] = []
  const keys: Record<string, keyof Fields> = {
    brand: 'brand',
    name: 'name',
    'product name': 'name',
    product: 'name',
    colour: 'colourLabel',
    color: 'colourLabel',
    shade: 'colourLabel',
    ...(fashion
      ? ({
          size: 'itemSize',
          material: 'material',
          materials: 'material',
          composition: 'material',
          fabric: 'material',
        } as const)
      : ({ series: 'series', line: 'series' } as const)),
  }
  for (const line of text
    .split(/[\n;|]/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const field = line.match(/^([a-z ]+?)\s*[:=–-]\s*(.+)$/i)
    const key = field && keys[field[1].toLowerCase()]
    if (field && key) {
      result[key] = field[2].trim()
      continue
    }
    if (fashion && /\d\s*%/.test(line)) {
      result.material = [result.material, line].filter(Boolean).join(', ')
      continue
    }
    if (fashion && /^size\s+./i.test(line)) {
      result.itemSize = line.slice(5).trim()
      continue
    }
    if (!fashion && /^(shade|colou?r)\s+./i.test(line)) {
      result.colourLabel = line.replace(/^(shade|colou?r)\s+/i, '')
      continue
    }
    if (!fashion && /^#?\d{2,4}\s+[a-z]/i.test(line) && !/^#?\d+\s*(?:ml|g|grams?|oz)\b/i.test(line)) {
      result.colourLabel = line
      continue
    }
    if (!/^(?:\d+[.,]?\d*\s*(?:ml|g|oz)\b|made in\b|ingredients\b|wash\b|care\b)/i.test(line)) free.push(line)
  }
  Object.assign(result, classifyProduct([result.name, ...free].join(' '), fashion))
  if (result.kind === 'Fragrances') {
    const { ml } = measurements(text)
    if (ml) result.volume = String(ml)
  }
  if (!inferNames) return result
  const names = free.filter(
    (line) => ![result.kind, result.format].some((v) => v && words(v) === words(line)),
  )
  if (!result.brand && (names.length > 1 || result.name)) result.brand = names.shift()
  if (!result.name && names.length) result.name = names[0]
  return result
}
