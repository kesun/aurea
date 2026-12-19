import { create } from 'zustand'
import type { LookPick, Photo } from '../features/types.ts'
import type { MakeupSource } from '../../engines/makeup.ts'
interface LookState {
  look: LookPick[]
  previousLook: LookPick[] | null
  playRows: MakeupSource[]
  playKind: string
  photos: Map<string, Photo>
  query: string
  family: string
  generation: number
}
export const useLook = create<LookState>(() => ({
  look: [],
  previousLook: null,
  playRows: [],
  playKind: 'Eyeshadow',
  photos: new Map(),
  query: '',
  family: '',
  generation: 0,
}))
