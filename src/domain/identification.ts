import { z } from 'zod'
import { parseReport } from './report.ts'

export function validBarcode(code: string) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code) || /^0+$/.test(code)) return false
  return [...code].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10 === 0
}
const styleCode = z
  .string()
  .trim()
  .min(3)
  .max(40)
  .regex(/^(?=.*\d)[\p{L}\d][\p{L}\d._/-]*$/u)
export const lookupQuery = z.union([
  z.strictObject({ barcode: z.string().refine(validBarcode) }),
  z.strictObject({ brand: z.string().trim().min(1).max(100), style: styleCode }),
])
export type LookupQuery = z.infer<typeof lookupQuery>
export type ProductMatch = { brand: string; name: string; size?: string; colour?: string }
const normalize = (s: string) => s.normalize('NFKC').toUpperCase().trim()
export function matchesCode(query: LookupQuery, item: { barcode?: string; style?: string; brand: string }) {
  return 'barcode' in query
    ? !!item.barcode &&
        validBarcode(item.barcode) &&
        query.barcode.padStart(14, '0') === item.barcode.padStart(14, '0')
    : !!item.style &&
        normalize(item.brand) === normalize(query.brand) &&
        normalize(item.style) === normalize(query.style)
}

export function labelCodes(report: string) {
  const parsed = parseReport(report)
  const raw = parsed?.raw ?? ''
  const model = parsed?.model
  const codes = new Set<string>()
  for (const line of raw.split('\n')) {
    const digits = line
      .trim()
      .replace(/^(?:upc|ean|gtin|barcode)\s*[:#-]?\s*/i, '')
      .replace(/[\s-]/g, '')
    if (validBarcode(digits)) codes.add(digits)
  }
  const proposed = typeof model?.barcode === 'string' ? model.barcode.replace(/[\s-]/g, '') : ''
  if (
    validBarcode(proposed) &&
    raw
      .split('\n')
      .some((line) => line.replace(/[\s-]/g, '').match(new RegExp('(?<!\\d)' + proposed + '(?!\\d)')))
  )
    codes.add(proposed)
  const styles = new Set<string>()
  for (const line of raw.split('\n')) {
    const printed = line.match(
      /^\s*(?:style|model|article|item|product|art\.?)(?:\s+(?:no\.?|number|code|id))?[\s:#]+(\S+)\s*$/i,
    )?.[1]
    if (styleCode.safeParse(printed).success && printed) styles.add(normalize(printed))
  }
  const suggested = styleCode.safeParse(model?.product_code)
  if (
    suggested.success &&
    normalize(raw)
      .split(/[^\p{L}\d._/-]+/u)
      .includes(normalize(suggested.data))
  )
    styles.add(normalize(suggested.data))
  return { barcode: codes.size === 1 ? [...codes][0] : '', style: styles.size === 1 ? [...styles][0] : '' }
}
