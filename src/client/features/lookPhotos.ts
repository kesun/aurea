import type { LookPick, Photo } from './types.ts'
import { lashMulti } from '../../domain/products.ts'
export function photoFor(x: LookPick, photos: Map<string, Photo>) {
  return (
    photos.get(x.key) ?? (x.format === lashMulti ? photos.get(x.key.replace(/-(base|top)$/, '')) : undefined)
  )
}
export function guideDetail(x: LookPick) {
  return (x.detail || '')
    .split(' · ')
    .filter((part: string) => part !== x.finish)
    .join(' · ')
}
