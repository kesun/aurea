import { aestheticWeight } from '../../domain/style.ts'
import { materialNames } from '../../domain/materials.ts'
import { coverOf } from '../../shared/inventory.ts'
import { create } from 'zustand'
import type { Product } from '../features/types'

export const scentKeys = ['volume', 'remaining', 'topNotes', 'heartNotes', 'baseNotes'] as const
export function editorDraft(p?: Product) {
  return {
    batch: null as null | { files: File[]; processed: number; grouped: number; variant: boolean },
    capture: p?.capture,
    inboxId: '',
    open: false,
    continued: false,
    current: -1,
    placePicked: false,
    styleOpen: false,
    rotatedPhoto: p?.photos[0]?.cardRotated ? p.photos[0].src : '',
    cover: p ? coverOf(p) : '',
    brand: p?.brand ?? '',
    name: p?.name ?? '',
    place: p?.place ?? '',
    series: p?.series ?? '',
    colourLabel: p?.colourLabel ?? '',
    kind: String(p?.kind ?? ''),
    format: p?.format ?? '',
    detail: p?.detail ?? '',
    lashPlacement: p?.lashPlacement ?? 'Upper',
    colourless: false,
    occasions: p?.occasions ?? [],
    aestheticLevels: Object.fromEntries(
      (p?.aesthetics ?? []).map((tag) => [tag, aestheticWeight(p ?? {}, tag)]),
    ),
    attributes: p?.attributes ?? {},
    wearState: p?.wearState ?? 'Available',
    quantity: String(p?.quantity ?? 1),
    existing: !!p,
    archived: !!p?.archivedAt,
    usedUp: !!p?.archivedAt,
    setAside: !!p?.setAside,
    backupCount: String(p?.backupCount || ''),
    refillCount: String(p?.refillCount || ''),
    itemSize: p?.size ?? '',
    materials: materialNames(p?.material),
    material: '',
    clearTexture: String(p?.colourlessFinish ?? ''),
    volume: String(p?.volume ?? ''),
    remaining: String(p?.remaining ?? ''),
    topNotes: String(p?.topNotes ?? ''),
    heartNotes: String(p?.heartNotes ?? ''),
    baseNotes: String(p?.baseNotes ?? ''),
    families: [] as string[],
  }
}
export const useEditorDraft = create<ReturnType<typeof editorDraft>>(() => editorDraft())
