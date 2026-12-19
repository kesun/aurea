import { create } from 'zustand'
import type { Product } from '../features/types.ts'
interface Selection {
  library: Product[] | null
  ids: Set<string>
}
export const useSelection = create<Selection>(() => ({ library: null, ids: new Set() }))
export function endSelection() {
  useSelection.setState({ library: null, ids: new Set() })
}
// Legacy products have no persisted UID until their next successful write.
// Temporary keys follow the original object across filters and sort changes.
const legacyIds = new WeakMap<Product, string>()
let nextLegacyId = 0
export function selectionId(p: Product) {
  if (p.uid) return p.uid
  const key = legacyIds.get(p) ?? 'legacy-' + nextLegacyId++
  legacyIds.set(p, key)
  return key
}
export function toggleSelected(p: Product) {
  const id = selectionId(p)
  const ids = new Set(useSelection.getState().ids)
  if (ids.has(id)) ids.delete(id)
  else ids.add(id)
  useSelection.setState({ ids })
}
const galleryKeys = ['aurea-gallery', 'aurea-shade-gallery', 'aurea-fashion-gallery']
export const useGallery = create(() => ({
  views: galleryKeys.map((key) => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem(key) === 'true'
    } catch {
      return false
    }
  }),
}))
export function toggleGallery(index: number) {
  const views = useGallery.getState().views.map((value, i) => (i === index ? !value : value))
  useGallery.setState({ views })
  try {
    localStorage.setItem(galleryKeys[index], String(views[index]))
  } catch {}
}
export function gridClass(library: boolean, compact: boolean) {
  return library ? (compact ? 'shades compact' : 'shades') : compact ? 'gallery' : ''
}
