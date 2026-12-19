import { create } from 'zustand'
import type { Product } from '../features/types'
type WardrobeDraft = {
  product?: Product
  seasons: string[]
  id: string
  name: string
}
export const useWardrobeDraft = create<WardrobeDraft>(() => ({ seasons: [], id: '', name: '' }))
export const useSetView = create<{ id: string }>(() => ({ id: '' }))
