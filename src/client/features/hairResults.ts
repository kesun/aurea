import { suitableOccasions } from '../../domain/style.ts'
import { hairCatalogue } from '../../domain/hairstyles.ts'
import { kitOptions, accessoryType, matchKit } from '../../engines/hair.ts'
import type { Item, HairPrefs } from '../../shared/inventory.ts'

type Filters = {
  flag: string
  kit: string
  query: string
  level: string
  shape: string
  time: string
}
export function hairIndex(items: Item[], focus: string) {
  const inventory = items.filter(accessoryType)
  const rows = hairCatalogue
    .filter((h) => !focus || h.tags.includes(focus))
    .map((h) => ({ h, missing: matchKit(h, inventory, [focus]).missing }))
    .sort((a, b) => a.h.time - b.h.time || a.h.id - b.h.id)
  return { rows, accessories: inventory.length }
}
export function hairResults(
  index: ReturnType<typeof hairIndex>,
  prefs: HairPrefs,
  { flag, kit, query, level, shape, time }: Filters,
) {
  const rows = index.rows
    .filter(
      ({ h }) =>
        (!query ||
          [
            h.name,
            h.shape,
            h.kit,
            ...h.tags,
            h.formality,
            ...suitableOccasions(h.formality),
            ...[...h.needs, h.extra].filter(Boolean).flatMap((code) => {
              const options = kitOptions(code)
              return options.includes('Scrunchie') ? options.slice(0, 1) : options
            }),
          ]
            .join(' ')
            .toLowerCase()
            .includes(query)) &&
        (!level || h.level === level) &&
        (!shape || h.shape === shape) &&
        (!time || h.time <= Number(time)) &&
        (!flag || prefs[h.id]?.includes(flag)),
    )
    .map(({ h, missing }) => ({ h, missing, flags: prefs[h.id] ?? [] }))
    .filter((r) => !kit || (kit === 'ready' ? !r.missing.length : r.missing.length))
  return { rows, accessories: index.accessories, total: hairCatalogue.length }
}
