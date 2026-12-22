import { makeupDraftSchema } from '../../shared/inventory.ts'
import { sessionDraft } from './sessionDraft.ts'
import { useEditing } from './navigation.ts'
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
const session = sessionDraft<LookPick[]>('aurea-playground-2', makeupDraftSchema, [])
const makeLook = (look: LookPick[] = []) =>
  create<LookState>(() => ({
    look,
    previousLook: null,
    playRows: [],
    playKind: 'Eyeshadow',
    photos: new Map(),
    query: '',
    family: '',
    generation: 0,
  }))

export const useLook = makeLook(session.read())
useLook.subscribe((next, prev) => session.save(next.look, prev.look))
export const makeupEditor = makeLook()
export function workingLook(state = useEditing.getState()) {
  return state.section === 'makeup' ? makeupEditor : useLook
}
export function useWorkingLook() {
  const useDraft = useEditing(workingLook)
  return useDraft()
}
