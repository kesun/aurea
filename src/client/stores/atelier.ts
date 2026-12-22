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
const schema = z.object({
  makeup,
  outfit: draftSchema,
  hair: z.number().int().nullable(),
  fragrance: z.string(),
  locks: z.array(z.enum(atelierSections)),
})
export type Canvas = z.infer<typeof schema>
export const blank: Canvas = { makeup: [], outfit: [], hair: null, fragrance: '', locks: [] }
const session = sessionDraft('aurea-atelier', schema, blank)
interface State {
  look: Canvas
  previous: Canvas | null
  compact: boolean
}
export const useAtelier = create<State>(() => ({ look: session.read(), previous: null, compact: false }))
useAtelier.subscribe((next, prev) => session.save(next.look, prev.look))
export function updateCanvas(change: Partial<Canvas>) {
  useAtelier.setState(({ look }) => ({ previous: look, look: { ...look, ...change } }))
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
  function valid(look: Canvas): Canvas {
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
  useAtelier.setState(({ look, previous }) => ({
    look: valid(look),
    previous: previous ? valid(previous) : null,
  }))
}

export function clearUnlocked({ outfit, makeup, hair, fragrance, locks }: Canvas) {
  const change: Partial<Canvas> = {}
  if (!locks.includes('outfit') && outfit.some((d) => !d.locked))
    change.outfit = outfit.filter((d) => d.locked)
  if (!locks.includes('makeup') && makeup.length) change.makeup = []
  if (!locks.includes('hair') && hair !== null) change.hair = null
  if (!locks.includes('fragrance') && fragrance) change.fragrance = ''
  return Object.keys(change).length ? change : null
}
