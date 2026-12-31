import { filterKey } from './collectionSelectors.ts'
import type { PrepGroup, PrepItem } from '../stores/results.ts'
import { scentStyles, pairScent, scentId } from '../../engines/fragrance.ts'
import type { Scent, LookPick, Product, Photo } from './types.ts'
import { byName } from '../../domain/controls.ts'
import { gridPhoto } from './catalog.ts'
import { scentFamilies } from '../../domain/products.ts'

// Style pairings are suggestions. Only the family and notes on the bottle record count as evidence.

export function currentScent(look: LookPick[], items: Product[]) {
  const pick = look.find((x) => x.style && x.scentKey)
  if (!pick?.style || !scentStyles[pick.style]) return
  return pairScent(
    items.filter(
      (p) => p.kind === 'Fragrances' && scentId(p as Parameters<typeof scentId>[0]) === pick.scentKey,
    ),
    pick.style,
    '',
    () => 0,
  )
}

export function scentInfo(scent: Scent, look: LookPick[]) {
  return scent
    ? {
        scent,
        photo: scent.cover ? gridPhoto(scent.cover) : '',
        style: look.find((x) => x.scentKey)?.style ?? '',
        families: scentFamilies({ kind: 'Fragrances', detail: scent.family }),
      }
    : null
}
export function prepFor(look: LookPick[], scent: Scent, ordered: LookPick[], photos: Map<string, Photo>) {
  // A palette can supply several steps. Clear styling and setting products
  // are attached to a step and have their own inventory keys.
  const unique = new Map<string, PrepItem>()
  for (const x of ordered) unique.set(x.productKey || x.key, x)
  for (const pick of look) {
    for (const x of [pick, pick.clearBrow, pick.clearFinish]) {
      if (x) unique.set(x.productKey || x.key, x)
    }
  }
  if (scent) unique.set(scent.key, scent)
  // Keep adjacent locations together without moving products ahead of their first use.
  const products = [...unique.values()]
  if (!ordered.length)
    products.sort((a, b) => {
      const left = filterKey(a.place),
        right = filterKey(b.place)
      return Number(!left) - Number(!right) || byName(left, right) || byName(a.name, b.name)
    })
  const groups: PrepGroup[] = []
  for (const [index, product] of products.entries()) {
    const key = filterKey(product.place)
    if (groups.at(-1)?.key !== key) groups.push({ key, place: product.place || '', entries: [] })
    groups.at(-1)!.entries.push({ ...product, index, photo: !!exteriorFor(product, photos) })
  }
  return { groups, products }
}

export function exteriorFor(product: PrepItem, photos: Map<string, Photo>) {
  return product.cover ? { photo: { src: product.cover } } : photos.get(product.productKey || product.key)
}
