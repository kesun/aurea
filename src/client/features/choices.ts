import { useLook, makeupEditor } from '../stores/look.ts'
import { playSources, playKinds } from './playground.ts'
import { clearPick, asAegyo, aegyoLiner, type MakeupSource } from '../../engines/makeup.ts'
import type { LookPick, Product, Photo } from './types.ts'
import { pairedLashes, hasUpper } from './look.ts'
import { falseLashes, lashMulti, isLashProduct } from '../../domain/products.ts'
import { colourFamily } from '../../engines/colour.ts'

export function refreshSources(items: Product[], revision: number) {
  const photos = new Map<string, Photo>()
  const playRows = playSources(items, photos)

  const resolvePicks = pickResolver(playRows)
  const counts = kindCounts(playRows)
  for (const store of [useLook, makeupEditor]) {
    let { look, previousLook, playKind } = store.getState()
    if (revision >= 0) {
      look = resolvePicks(look)
      if (previousLook) previousLook = resolvePicks(previousLook)
    }
    if (!counts.get(playKind)) playKind = playRows[0]?.kind || 'Eyeshadow'
    store.setState({ look, previousLook, playKind, playRows, photos })
  }
  return resolvePicks
}
export function pickResolver(playRows: MakeupSource[]) {
  // Refresh picks by stable IDs after edits or a reload.
  const currentShades = new Map<string, LookPick>()
  for (const p of playRows) {
    if (!p.shades.length) currentShades.set(p.key, clearPick(p))
    for (const x of p.shades) currentShades.set(x.key, x)
  }
  // A saved look or Undo must not bring back a product that is no longer available.
  const products = new Map(playRows.map((p) => [p.key, p]))
  return (picks: LookPick[]) => {
    const next: LookPick[] = []
    for (const pick of picks) {
      const saved = currentShades.get(pick.key) ?? currentShades.get(pick.key.replace(/-(base|top)$/, ''))
      if (!saved || (pick.kind === falseLashes && pick.role !== saved.role)) continue
      if (saved.kind !== pick.kind && !(pick.kind === 'Aegyo sal' && aegyoLiner(saved))) continue
      const source = pick.kind === 'Aegyo sal' ? asAegyo(saved) : saved
      const finish = pick.clearFinish && products.get(pick.clearFinish.key)
      const brow = pick.clearBrow && products.get(pick.clearBrow.key)
      next.push({
        ...pick,
        productKey: source.productKey,
        c: source.c,
        format: source.format,
        name: source.name,
        place: source.place,
        purpose: source.purpose,
        finish: source.finish,
        detail: source.detail,
        label: source.label,
        clearFinish: finish && pick.clearFinish ? { ...pick.clearFinish, name: finish.name } : undefined,
        clearBrow:
          brow && pick.clearBrow
            ? {
                ...pick.clearBrow,
                finish: brow.surface,
                name: brow.name,
                place: brow.place,
                detail: brow.finish ? brow.finish + ' hold' : '',
              }
            : undefined,
      })
    }
    return pairedLashes(next)
  }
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
      if (!colour && !q) {
        pans.push(x)
        continue
      }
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
