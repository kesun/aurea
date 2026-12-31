export const key = (s = '') => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')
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

export type BrandSource = { brand: string; collection?: string; capture?: { alias?: string } }
export function identifyBrand(lines: string[], reported: string, items: BrandSource[], fashion: boolean) {
  const keys = new Set(lines.map(key))
  const learned = new Map<string, Set<string>>()
  let known = ''
  for (const item of items) {
    if ((item.collection === 'fashion') !== fashion) continue
    if (!known && item.brand && keys.has(key(item.brand))) known = item.brand
    const alias = item.capture?.alias
    if (!alias) continue
    if (!learned.has(alias)) learned.set(alias, new Set())
    if (item.brand) learned.get(alias)!.add(item.brand)
  }
  const alias =
    lines.find((line) => aliases.has(line) || learned.has(line)) ||
    (reported && reported.length <= 120 && lines.includes(reported) ? reported : undefined)
  const confirmed = learned.get(alias ?? '')
  const brand =
    (confirmed?.size === 1 ? [...confirmed][0] : '') ||
    aliases.get(alias ?? '') ||
    known ||
    reported ||
    (!fashion && keys.has('chanel') ? 'Chanel' : '')
  return { alias, brand }
}
export function labelSeries(brand: string, lines: string[], series: string, shade = '') {
  if (brand === 'Flower Knows' && lines.includes('小天使系列')) return 'Little Angel Collection'
  return key(shade).replace(/^\d+\s+/, '') === key(series) ? '' : series
}
