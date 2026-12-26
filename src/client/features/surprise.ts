import { createCombo } from '../../engines/routine.ts'
import { pairScent } from '../../engines/fragrance.ts'
import type { LookPick, Product } from './types.ts'
import { workingLook } from '../stores/look.ts'
import { currentScent } from './preparation.ts'
import { changeLook } from './look.ts'

export function surprise(index: number, items: Product[], onePalette: boolean) {
  const { playRows, look } = workingLook().getState()
  const next: LookPick[] = createCombo(playRows, index, look, Math.random, onePalette)
  if (!next.length) return false
  const scent = pairScent(items, next[0].style!, currentScent(look, items)?.key)
  if (scent) for (const x of next) x.scentKey = scent.key
  changeLook(next, false, true)
  return true
}
