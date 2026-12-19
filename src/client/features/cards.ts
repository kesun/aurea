import { seasonLabel } from './collectionSelectors.ts'
import type { Product } from './types.ts'
import { isFashion } from './wardrobe.ts'
import { esc, matchList } from './catalog.ts'
import { productTitle, productType, isClear, surfaceFinish } from '../../domain/products.ts'
import { byName, clearChip } from './controls.ts'
import { stockLabel } from './stock.ts'
import { session } from './session.ts'
import { attrText } from './playground.ts'
import { colourFamily } from '../../engines/colour.ts'

export function cardLabels(p: Product) {
  const line = [p.brand, isFashion(p) ? '' : p.series].filter(Boolean).join(' \u00b7 ')
  const heading = productTitle(p)
  const types = [p.kind, productType(p)]
    .filter((v, i, all) => v && byName(v, heading) !== 0 && all.findIndex((t) => byName(t!, v) === 0) === i)
    .join(' · ')
  const caption = [types, p.setAside ? 'Set aside' : '', stockLabel(p)].filter(Boolean)
  const title = [line, heading, p.colourLabel, types, isFashion(p) ? seasonLabel(p) : p.detail]
    .filter(Boolean)
    .join(' / ')
  return { line, heading, title, caption }
}
export function cardHeading(p: Product) {
  const { line, heading, title, caption } = cardLabels(p)
  const code = p.colourLabel ? '<span class=productCode>' + esc(p.colourLabel) + '</span>' : ''
  return (
    '<div class=cardLabel title="' +
    esc(title).replaceAll('"', '&quot;') +
    '"><div class=brand>' +
    esc(line) +
    '</div><h3><span>' +
    esc(heading) +
    '</span>' +
    code +
    '</h3>' +
    caption.map((text) => '<div class=cardType>' + esc(text) + '</div>').join('') +
    '</div>'
  )
}

export function cardDetails(p: Product, matches: number[]) {
  if (isFashion(p)) {
    const set = session.wardrobeSets.get(p.setId || '')
    const badge = set
      ? '<span role="button" tabindex="0" class=setBadge aria-label="View set ' +
        attrText(set.name) +
        '"><svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="5"/><circle cx="15" cy="7" r="5"/></svg><span>' +
        esc(set.name) +
        '</span> · ' +
        set.pieces.length +
        '</span>'
      : ''
    return (
      (p.colours || []).map((c) => '<i class=wardSwatch style="background:' + c + '"></i>').join('') +
      '<small>' +
      esc(
        [p.size, p.material, seasonLabel(p), p.wearState, (p.quantity ?? 0) > 1 ? '× ' + p.quantity : '']
          .filter(Boolean)
          .join(' · '),
      ) +
      '</small>' +
      badge
    )
  }
  if (p.kind === 'Fragrances') {
    const info = [
      p.detail,
      p.volume && p.volume + ' ml',
      p.remaining !== '' && p.remaining != null ? p.remaining + '% left' : '',
    ]
    return '<small>' + esc(info.filter(Boolean).join(' / ')) + '</small>'
  }
  const formatLabel =
    (!p.shades.length || p.kind === 'Mascara') && p.detail ? '<small>' + esc(p.detail) + '</small>' : ''
  if (isClear(p)) return formatLabel + '<div class=matches>' + clearChip(surfaceFinish(p)) + '</div>'
  const indices = matches.length ? matches : p.shades.map((_, i) => i)
  const swatches = indices.map((id) => ({
    c: p.shades[id].c,
    n: colourFamily(p.shades[id].c) + ' ' + p.shades[id].c,
  }))
  return formatLabel + '<div class=matches>' + matchList(swatches, matches.length > 0) + '</div>'
}
