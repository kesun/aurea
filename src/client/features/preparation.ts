import { session } from './session.ts'
import { scentStyles, pairScent, scentId } from '../../engines/fragrance.ts'
import type { Scent, LookPick } from './types.ts'
import { $, byName } from './controls.ts'
import { attrText } from './playground.ts'
import { gridPhoto, esc, filterKey } from './catalog.ts'
import { families } from '../../engines/colour.ts'
import { scentFamilies } from '../../domain/products.ts'
import { placeTag } from './instructions.ts'
import { openProductPhoto, exteriorFor } from './lookPhotos.ts'

// Style pairings are suggestions. Only the family and notes on the bottle record count as evidence.

export function currentScent() {
  const pick = session.look.find((x) => x.style && x.scentKey)
  if (!pick?.style || !scentStyles[pick.style]) return
  return pairScent(
    session.items.filter(
      (p) => p.kind === 'Fragrances' && scentId(p as Parameters<typeof scentId>[0]) === pick.scentKey,
    ),
    pick.style,
    '',
    () => 0,
  )
}

export function drawScent(scent: Scent) {
  const box = $('scentPair')
  box.hidden = !scent
  if (!scent) {
    box.innerHTML = ''
    return
  }
  const photo = scent.cover ? '<img src="' + attrText(gridPhoto(scent.cover)) + '" alt="">' : ''
  const title = scent.score ? 'Fragrance pairing' : 'Fragrance from your collection'
  const families = scentFamilies({ kind: 'Fragrances', detail: scent.family })
    .map((f) => '<span>' + esc(f) + '</span>')
    .join('')
  box.innerHTML =
    photo +
    '<div><small>' +
    title +
    '</small><div class=scentName>' +
    placeTag(scent.place) +
    ' ' +
    esc(scent.name) +
    (families ? '<span class=scentFamilies>' + families + '</span>' : '') +
    '</div>' +
    '<small>For ' +
    esc(session.look.find((x) => x.scentKey)!.style!) +
    ' · ' +
    scent.idea +
    '</small></div>'
}

export function drawPrepList(scent: Scent, ordered: LookPick[]) {
  // A palette can supply several steps. Clear styling and setting products
  // are attached to a step and have their own inventory keys.
  const unique = new Map()
  for (const x of ordered) unique.set(x.productKey || x.key, x)
  for (const pick of session.look) {
    for (const x of [pick, pick.clearBrow, pick.clearFinish]) {
      if (x) unique.set(x.productKey || x.key, x)
    }
  }
  if (scent) unique.set(scent.key, scent)
  const prep = $('prepList')
  if (prep.hidden) prep.open = true
  prep.hidden = !unique.size
  $('prepCount').textContent = unique.size + (unique.size === 1 ? ' product' : ' products')
  // Keep adjacent locations together without moving products ahead of their first use.
  const products = [...unique.values()]
  if (!ordered.length)
    products.sort((a, b) => {
      const left = filterKey(a.place),
        right = filterKey(b.place)
      return Number(!left) - Number(!right) || byName(left, right) || byName(a.name, b.name)
    })
  const groups: { key: string; place: string; entries: { name: string; place: string; key: string }[] }[] = []
  for (const product of products) {
    const key = filterKey(product.place)
    if (groups.at(-1)?.key !== key) groups.push({ key, place: product.place || '', entries: [] })
    groups.at(-1)!.entries.push(product)
  }
  const prepGroups = $('prepGroups')
  prepGroups.onclick = (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('button[data-prep]')
    if (button)
      return openProductPhoto(exteriorFor(products[Number(button.dataset.prep)]), () =>
        prepGroups.contains(button),
      )
  }
  let index = 0
  prepGroups.innerHTML = groups
    .map(
      ({ place, entries }) =>
        '<div>' +
        placeTag(place.trim() || 'No location') +
        '<ul>' +
        entries
          .map((product) => {
            const i = index++,
              name = esc(product.name)
            return (
              '<li>' +
              (exteriorFor(product)
                ? '<button type="button" data-prep="' +
                  i +
                  '" aria-haspopup="dialog" aria-label="View exterior photo of ' +
                  attrText(product.name) +
                  '">' +
                  name +
                  '</button>'
                : name) +
              '</li>'
            )
          })
          .join('') +
        '</ul></div>',
    )
    .join('')
}
