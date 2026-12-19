import type { Product } from './types.ts'
import { isFashion } from './wardrobe.ts'
import { session } from './session.ts'
export function inCollection(p: Product) {
  return !p.archivedAt && isFashion(p) === session.fashion
}
