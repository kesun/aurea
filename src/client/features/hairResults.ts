import { suitableOccasions } from '../../domain/style.ts'
import { hairCatalogue } from '../../domain/hairstyles.ts'
import { kitOptions, accessoryType, matchKit } from '../../engines/hair.ts'
import type { Item, HairPrefs } from '../../shared/inventory.ts'

type Filters = {
  focus: string
  flag: string
  kit: string
  query: string
  level: string
  shape: string
  time: string
}
export function hairResults(
  items: Item[],
  prefs: HairPrefs,
  { focus, flag, kit, query, level, shape, time }: Filters,
) {
  const inventory = items.filter(accessoryType)
  const rows = hairCatalogue
    .filter(
      (h) =>
        (!query ||
          [
            h.name,
            h.shape,
            h.kit,
            ...h.tags,
            h.formality,
            ...suitableOccasions(h.formality),
            ...[...h.needs, h.extra].filter(Boolean).map((code) => kitOptions(code)[0]),
          ]
            .join(' ')
            .toLowerCase()
            .includes(query)) &&
        (!level || h.level === level) &&
        (!shape || h.shape === shape) &&
        (!time || h.time <= Number(time)) &&
        (!focus || h.tags.includes(focus)) &&
        (!flag || prefs[h.id]?.includes(flag)),
    )
    .map((h) => ({ h, missing: matchKit(h, inventory, focus).missing, flags: prefs[h.id] ?? [] }))
    .filter((r) => !kit || (kit === 'ready' ? !r.missing.length : r.missing.length))
    .sort((a, b) => a.h.time - b.h.time || a.h.id - b.h.id)
  return { rows, accessories: inventory.length, total: hairCatalogue.length }
}
