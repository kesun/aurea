import { useLook } from '../stores/look.ts'
import { playSources, playKinds } from './playground.ts'
import { clearPick, asAegyo, aegyoLiner, type MakeupSource } from '../../engines/makeup.ts'
import type { LookPick, Product, Photo } from './types.ts'
import { saveLook, pairedLashes, hasUpper } from './look.ts'
import { falseLashes, lashMulti, isLashProduct } from '../../domain/products.ts'
import { colourFamily } from '../../engines/colour.ts'

export function refreshSources(items: Product[], revision: number) {
  const photos = new Map<string, Photo>()
  const playRows = playSources(items, photos)
  let { look, previousLook, playKind } = useLook.getState()
  // Refresh picks by stable IDs after edits or a reload.
  const currentShades = new Map<string, LookPick>()
  for (const p of playRows) {
    if (!p.shades.length) currentShades.set(p.key, clearPick(p))
    for (const x of p.shades) currentShades.set(x.key, x)
  }
  // A saved look or Undo must not bring back a product that is no longer available.
  const availableKeys = new Set(playRows.map((p) => p.key))
  function availablePicks(picks: LookPick[]) {
    return pairedLashes(
      picks.filter((x) => {
        const source = currentShades.get(x.key) ?? currentShades.get(x.key.replace(/-(base|top)$/, ''))
        return (
          source &&
          (x.kind !== falseLashes || x.role === source.role) &&
          (source.kind === x.kind || (x.kind === 'Aegyo sal' && aegyoLiner(source)))
        )
      }),
    ).map((x) => {
      if (x.clearFinish && !availableKeys.has(x.clearFinish!.key)) {
        x = { ...x }
        delete x.clearFinish
      }
      if (x.clearBrow && !availableKeys.has(x.clearBrow!.key)) {
        x = { ...x }
        delete x.clearBrow
      }
      return {
        ...x,
        clearBrow: x.clearBrow ? { ...x.clearBrow } : undefined,
        clearFinish: x.clearFinish ? { ...x.clearFinish } : undefined,
      }
    })
  }
  if (revision >= 0) {
    look = availablePicks(look)
    if (previousLook) previousLook = availablePicks(previousLook)
  }
  for (const x of [...look, ...(previousLook ?? [])]) {
    const saved = currentShades.get(x.key) || currentShades.get(x.key?.replace(/-(base|top)$/, ''))
    if (saved) {
      const source = x.kind === 'Aegyo sal' ? asAegyo(saved) : saved
      x.productKey = source.productKey
      x.c = source.c
      x.format = source.format
      x.name = source.name
      x.place = source.place
      x.purpose = source.purpose
      x.finish = source.finish
      x.detail = source.detail
      x.label = source.label
    }
    if (x.clearFinish) {
      const product = playRows.find((p) => p.key === x.clearFinish!.key)
      if (product) x.clearFinish.name = product.name
    }
    if (x.clearBrow) {
      const brow = playRows.find((p) => p.key === x.clearBrow!.key)
      if (brow)
        Object.assign(x.clearBrow, {
          finish: brow.surface,
          name: brow.name,
          place: brow.place,
          detail: [brow.finish && brow.finish + ' hold'].filter(Boolean).join(' · '),
        })
    }
  }

  const counts = kindCounts(playRows)
  if (!counts.get(playKind)) playKind = playRows[0]?.kind || 'Eyeshadow'
  useLook.setState({ look, previousLook, playKind, playRows, photos })
  if (revision >= 0) saveLook()
}
export function kindCounts(playRows: MakeupSource[]) {
  const counts = new Map(playKinds.map((k) => [k, 0]))
  for (const p of playRows) counts.set(p.kind, counts.get(p.kind)! + (p.shades.length || 1))
  counts.set(
    'Aegyo sal',
    counts.get('Aegyo sal')! + playRows.flatMap((p) => p.shades).filter(aegyoLiner).length,
  )

  return counts
}
export function choiceGroups({
  playRows,
  look,
  playKind,
  query,
  family: colour,
}: ReturnType<typeof useLook.getState>) {
  const wearingLashes = hasUpper(look)
  const q = query.trim().toLowerCase()
  const groups: { title: string; pans: LookPick[] }[] = []
  for (const p of playRows) {
    const borrowed = playKind === 'Aegyo sal' && p.kind === 'Eyeliner'
    if (p.kind !== playKind && !borrowed) continue
    const pans: LookPick[] = []
    const choices: LookPick[] =
      !p.shades.length && !borrowed
        ? [clearPick(p)]
        : borrowed
          ? p.shades.filter(aegyoLiner).map(asAegyo)
          : p.kind === 'Mascara' && p.format === lashMulti
            ? p.shades.flatMap((x) => [
                { ...x, role: 'lashBase', label: 'Base', key: x.key + '-base' },
                x,
                { ...x, role: 'lashTop', label: 'Top coat', key: x.key + '-top' },
              ])
            : p.shades
    for (const x of choices) {
      if (wearingLashes && x.role === 'lashTop') continue
      const familyName = x.c ? colourFamily(x.c) : x.kind === falseLashes ? '' : 'Clear'
      if (
        (colour && familyName !== colour) ||
        ![x.name, x.label, x.format, x.detail, x.place, x.c, familyName].join(' ').toLowerCase().includes(q)
      )
        continue

      pans.push(x)
    }
    if (pans.length)
      groups.push({
        title: isLashProduct(p.kind) ? [p.name, p.finish].filter(Boolean).join(' · ') : p.name,
        pans,
      })
  }
  return groups
}
