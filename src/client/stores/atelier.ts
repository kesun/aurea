import { sessionDraft } from './sessionDraft'
import { atelierSections } from './navigation'
import type { LookPick } from '../features/types'
import { create } from 'zustand'
import { z } from 'zod'
import { makeupDraftSchema, type Item } from '../../shared/inventory'
import { hairCatalogue } from '../../domain/hairstyles'
import { availableFragrance } from '../../engines/fragrance'
import { draftSchema, type Draft } from './outfit'

const makeup: z.ZodType<LookPick[]> = makeupDraftSchema
export const canvasSchema = z.object({
  makeup,
  outfit: draftSchema,
  hair: z.number().int().nullable(),
  fragrance: z.string(),
  locks: z.array(z.enum(atelierSections)),
})
export type Canvas = z.infer<typeof canvasSchema>
export const blank: Canvas = { makeup: [], outfit: [], hair: null, fragrance: '', locks: [] }
const session = sessionDraft('aurea-atelier', canvasSchema, blank)
interface State {
  look: Canvas
  past: Canvas[]
  future: Canvas[]
}
export const useAtelier = create<State>(() => ({ look: session.read(), past: [], future: [] }))
useAtelier.subscribe((next, prev) => session.save(next.look, prev.look))
export function updateCanvas(change: Partial<Canvas>) {
  useAtelier.setState(({ look, past }) => ({
    past: [...past.slice(-29), look],
    future: [],
    look: { ...look, ...change },
  }))
}
export function travel(direction: 'past' | 'future') {
  const state = useAtelier.getState()
  const list = state[direction]
  const look = list.at(-1)
  if (!look) return
  const other = direction === 'past' ? 'future' : 'past'
  useAtelier.setState({ look, [direction]: list.slice(0, -1), [other]: [...state[other], state.look] })
}
export function mergeOutfit(current: Draft, incoming: Draft) {
  const fixed = current.filter((d) => d.locked)
  return [...fixed, ...incoming.filter((d) => !fixed.some((x) => x.uid === d.uid))]
}
export function refreshAtelier(
  items: Item[],
  available: Set<string>,
  resolvePicks: (picks: LookPick[]) => LookPick[],
) {
  const valid = validateLook(items, available, resolvePicks)
  useAtelier.setState(({ look, past, future }) => ({
    look: valid(look),
    past: past.map(valid),
    future: future.map(valid),
  }))
}
export function validateLook(
  items: Item[],
  available: Set<string>,
  resolvePicks: (picks: LookPick[]) => LookPick[],
) {
  return (look: Canvas): Canvas => {
    const makeup = resolvePicks(look.makeup)
    const outfit = look.outfit.filter((d) => available.has(d.uid))
    const hair = hairCatalogue.some((h) => h.id === look.hair) ? look.hair : null
    const fragrance = items.some((p) => p.uid === look.fragrance && availableFragrance(p))
      ? look.fragrance
      : ''
    const locks = look.locks.filter(
      (section) => ({ makeup: makeup.length, outfit: outfit.length, hair, fragrance })[section],
    )
    return { makeup, outfit, hair, fragrance, locks }
  }
}

export function clearUnlocked({ outfit, makeup, hair, fragrance, locks }: Canvas, items: Item[]) {
  const keep = outfit.filter(
    (d) =>
      d.locked ||
      (locks.includes('hair') && items.some((p) => p.uid === d.uid && p.kind === 'Hair accessories')),
  )
  const change: Partial<Canvas> = {}
  if (!locks.includes('outfit') && keep.length !== outfit.length) change.outfit = keep
  if (!locks.includes('makeup') && makeup.length) change.makeup = []
  if (!locks.includes('hair') && hair !== null) change.hair = null
  if (!locks.includes('fragrance') && fragrance) change.fragrance = ''
  return Object.keys(change).length ? change : null
}
