import { sessionDraft } from './sessionDraft.ts'
import { useEditing } from './navigation.ts'
import { create } from 'zustand'
import { z } from 'zod'
import type { Item } from '../../shared/inventory'
import { availableForStyling } from '../../engines/styling'

export const draftSchema = z.array(z.object({ uid: z.string(), locked: z.boolean() }))
export type Draft = z.infer<typeof draftSchema>
const session = sessionDraft('aurea-outfit', draftSchema, [])
interface OutfitState {
  draft: Draft
  previous: Draft | null
  message: string
}
export const useOutfit = create<OutfitState>(() => ({ draft: session.read(), previous: null, message: '' }))
export const outfitEditor = create<OutfitState>(() => ({ draft: [], previous: null, message: '' }))
export function workingOutfit(state = useEditing.getState()) {
  return state.section === 'outfit' ? outfitEditor : useOutfit
}
useOutfit.subscribe((next, prev) => session.save(next.draft, prev.draft))
export function changeOutfit(draft: Draft, message = '') {
  workingOutfit().setState((s) => ({ draft, previous: s.draft, message }))
}
export function undoOutfit() {
  const { previous } = workingOutfit().getState()
  if (previous) workingOutfit().setState({ draft: previous, previous: null, message: '' })
}
export function wardrobeChoices(items: Item[]) {
  return items.filter((p) => p.collection === 'fashion').filter(availableForStyling)
}
export function resolveOutfit(pieces: ReturnType<typeof wardrobeChoices>, draft: Draft) {
  const byId = new Map(pieces.map((p, index) => [p.uid, { p, index }]))
  return draft.flatMap((d) => {
    const entry = byId.get(d.uid)
    return entry ? [{ ...d, ...entry }] : []
  })
}
export function refreshOutfit(items: Item[]) {
  const valid = new Set(wardrobeChoices(items).map((p) => p.uid))
  for (const store of [useOutfit, outfitEditor]) {
    const { draft, previous } = store.getState()
    const next = draft.filter((d) => valid.has(d.uid))
    if (next.length !== draft.length || previous?.some((d) => !valid.has(d.uid))) {
      store.setState({ draft: next, previous: null, message: '' })
    }
  }
  return valid
}
