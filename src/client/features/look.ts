import type { LookPick } from './types.ts'
import { useLook } from '../stores/look.ts'
import { falseLashes, isLashProduct } from '../../domain/products.ts'
import { lookKey } from './playground.ts'
export const hasUpper = (items: LookPick[]) =>
  items.some((x) => x.kind === falseLashes && x.role === 'lashes')
export function pairedLashes(items: LookPick[]) {
  return hasUpper(items) ? items : items.filter((x) => x.role !== 'lowerLashes')
}
function addLash(items: LookPick[], x: LookPick) {
  // Replace the same step and display the routine in application order.
  const rest = items.filter((y) => !isLashProduct(y.kind))
  const lashes = items.filter(
    (y) =>
      isLashProduct(y.kind) &&
      !(x.kind === falseLashes && y.role === 'lashTop') &&
      y.role !== x.role &&
      y.productKey !== x.productKey,
  )
  const order = ['lashBase', 'lashes', 'lowerLashes', 'lashTop']
  const style = items.find((y) => y.style)?.style
  lashes.push({ ...x, style, weight: x.role === 'lashes' ? 4 : 1 })
  return rest.concat(lashes.sort((a, b) => order.indexOf(a.role!) - order.indexOf(b.role!)))
}

export function saveLook() {
  try {
    sessionStorage.setItem(lookKey, JSON.stringify(useLook.getState().look))
  } catch {}
}
export function changeLook(next: LookPick[], undo = false, generated = false) {
  useLook.setState((s) => ({
    previousLook: undo ? null : s.look,
    look: pairedLashes(next),
    generation: s.generation + Number(generated),
  }))
  saveLook()
}
export function togglePick(x: LookPick) {
  const { look } = useLook.getState()
  if (x.role === 'lowerLashes' && !hasUpper(look)) return false
  const adding = !look.some((item) => item.key === x.key)
  changeLook(
    adding
      ? isLashProduct(x.kind)
        ? addLash(look, x)
        : [...look, x]
      : look.filter((item) => item.key !== x.key),
  )
  return adding
}
