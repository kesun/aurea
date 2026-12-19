import type { Product } from './types.ts'
import { placeOrder } from './suggestions.ts'
export function batchFields(fashion: boolean) {
  return fashion
    ? ([
        ['place', 'Where it’s stored'],
        ['size', 'Size'],
        ['material', 'Material'],
      ] as const)
    : ([
        ['place', 'Where it’s stored'],
        ['setAside', 'Availability'],
      ] as const)
}
export function batchUpdate(
  source: Product[],
  selected: Set<Product>,
  patch: { setAside?: boolean; place?: string; size?: string; material?: string },
) {
  const order = source.reduce((max, p) => Math.max(max, placeOrder(p)), 0) + 1
  return source.map((p) => {
    if (!selected.has(p)) return p
    const next = { ...p, ...patch }
    if ('place' in patch && patch.place !== p.place) next.placeOrder = order
    if (next.setAside === false) delete next.setAside
    return next
  })
}
