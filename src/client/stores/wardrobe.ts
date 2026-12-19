import { create } from 'zustand'
import type { Product } from '../features/types'
type WardrobeDraft = {
  invalid: number
  product?: Product
  seasons: string[]
  id: string
  name: string
}
export const useWardrobeDraft = create<WardrobeDraft>(() => ({ invalid: 0, seasons: [], id: '', name: '' }))
export const useSetView = create<{ id: string }>(() => ({ id: '' }))
