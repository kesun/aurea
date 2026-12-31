import { advanceBatch, pauseBatch } from './photoBatch'
import { continueEntry } from './editor'
import { materialNames } from '../../domain/materials.ts'
import { isReadOnly } from '../stores/connection.ts'
import { useNavigation } from '../stores/navigation.ts'
import { currentInventory } from '../api/library.ts'
import { useShades } from '../stores/shades.ts'
import { useWardrobeDraft } from '../stores/wardrobe.ts'
import { inboxItemSchema, itemSchema } from '../../shared/inventory.ts'

import { falseLashes, clearFormat, settingKind, optionalShade } from '../../domain/products.ts'
import { editorPans, unitLabel } from './editorOptions.ts'
import type { Product } from './types.ts'
import { readStock, validStock, stockFields, stockLabel } from './stock.ts'
import { assignSet, startPiece } from './wardrobe.ts'
import { scentKeys, useEditorDraft } from '../stores/editor.ts'
import { saveStyle } from './attributes.ts'
import { rememberPlace } from './suggestions.ts'
import { writeShared } from './sync.ts'
export function saveProduct(submitter: HTMLElement | null) {
  const { items, hairPrefs, inbox = [] } = currentInventory()
  const fashion = useNavigation.getState().world === 'fashion'
  const draft = useEditorDraft.getState()
  const { tiers, choosing, rows } = useShades.getState()
  if (isReadOnly()) return
  const toInbox = submitter?.id === 'saveDraft' && draft.current < 0
  const previous = draft.inboxId ? inbox.find((item) => item.uid === draft.inboxId) : items[draft.current]
  const scent = draft.kind === 'Fragrances'
  if ((draft.inboxId || toInbox) && scent && tiers.length)
    return alert('Switch back to a makeup category and remove interior photos before saving as a fragrance.')
  if (
    toInbox &&
    !draft.cover &&
    !tiers.length &&
    !draft.name.trim() &&
    !draft.brand.trim() &&
    !rows.length &&
    !draft.colourLabel.trim() &&
    !draft.materials.length &&
    !draft.material.trim() &&
    !draft.itemSize.trim()
  )
    return alert('Add a photo or identifying details first.')
  if (draft.batch) {
    if (draft.batch.end === draft.batch.index || (!draft.cover && !tiers.length))
      return alert('Add a photo or skip this item.')
    if (scent && tiers.length)
      return alert('Fragrances use a bottle photo. Move the photo to the cover or remove extra photos first.')
  }
  const clearBrow = draft.kind === 'Eyebrow' && draft.format === 'Clear gel'
  const clear = !fashion && !scent && (draft.colourless || clearFormat(draft.kind, draft.format))
  if (!scent && !clear && choosing) return alert('Apply or cancel white balance before saving.')
  let shades = Array.from(fashion ? [] : rows, ({ uid, c, f, point, raw, manual, tier, area, n }, i) => ({
    uid,
    tier,
    area,
    raw,
    manual,
    c,
    n: (editorPans() && n.trim()) || unitLabel(i, rows.length, editorPans()),
    f,
    point,
  }))
  if (draft.kind === settingKind) for (const shade of shades) shade.f = draft.detail || 'Unknown'
  if (clear && shades.length) {
    if (!confirm('Saving as clear removes the recorded shades. Keep the product photos and continue?')) return
    shades = []
  }
  if (!toInbox && !fashion && !scent && !clear && !optionalShade(draft.kind, draft.format) && !shades.length)
    return alert('Sample the photo or add a shade first.')
  const p = {
    brand: draft.brand.trim(),
    name: draft.name.trim(),
    place: draft.place.trim(),
    kind: draft.kind,
    colourLabel: draft.colourLabel.trim(),
    series: draft.series.trim(),
    shades,
    photos: [
      ...(draft.cover ? [{ position: -1, src: draft.cover }] : []),
      ...(scent ? [] : tiers.map(({ src, whiteRef }, position) => ({ src, whiteRef, position }))),
    ],
    format:
      draft.kind === 'Eyebrow' && draft.format === 'Powder' && shades.length > 1
        ? 'Powder palette'
        : draft.format,
    detail: scent ? draft.families.join(', ') : draft.detail,
  } as Product

  if (draft.rotatedPhoto && p.photos[0]?.src === draft.rotatedPhoto) p.photos[0].cardRotated = true
  if (draft.kind === falseLashes) p.lashPlacement = draft.lashPlacement
  if (!fashion) {
    const counts = readStock(draft)
    if (draft.setAside) p.setAside = true
    if (!validStock(counts)) return alert('Enter whole numbers of zero or more for backups and refills.')
    for (const key of stockFields) if (counts[key]) p[key] = counts[key]
    if (draft.current >= 0 && draft.usedUp) {
      if (
        !items[draft.current].archivedAt &&
        stockLabel(p) &&
        !confirm(
          'This entry includes ' +
            stockLabel(p) +
            '. Archive the entire entry? To keep using a spare, cancel, untick Used up and reduce the spare count instead.',
        )
      )
        return
      p.archivedAt = items[draft.current].archivedAt || Date.now()
    }
  }
  if (fashion) {
    delete p.series
    delete p.detail
    p.seasons = useWardrobeDraft.getState().seasons
    if (!assignSet(p)) return
    Object.assign(p, {
      collection: 'fashion',
      colours: rows.length ? rows.map((r) => r.c) : undefined,
      colourSamples: rows.some((r) => r.point)
        ? rows.map(({ tier, point, raw, area, manual }) =>
            point ? { tier, point, raw, area, manual } : null,
          )
        : undefined,
      size: draft.itemSize.trim(),
      material: materialNames(draft.material, draft.materials).join(', '),
      shades: [],
    })
  } else if (clear || (!toInbox && !scent && draft.kind !== falseLashes && !shades.length)) {
    p.colourless = true
    if (p.kind !== settingKind && draft.clearTexture)
      p.colourlessFinish = draft.clearTexture as Product['colourlessFinish']
    if (clearBrow) p.colourLabel = ''
  } else if (scent) {
    if (
      draft.current >= 0 &&
      items[draft.current].kind !== 'Fragrances' &&
      !confirm('Changing to Fragrances removes the saved makeup shades and product photos. Continue?')
    )
      return
    Object.assign(p, { shades: [], colourLabel: '' })
    for (const key of scentKeys) p[key] = draft[key].trim()
  } else if (
    draft.current >= 0 &&
    items[draft.current].kind === 'Fragrances' &&
    !confirm('Changing category removes the saved fragrance details. Continue?')
  )
    return
  if (previous?.capture) p.capture = previous.capture
  saveStyle(p, previous)
  rememberPlace(p, previous)
  const remaining = draft.inboxId ? inbox.filter((item) => item.uid !== draft.inboxId) : inbox
  if (toInbox) {
    if (!inboxItemSchema.safeParse(p).success) return alert('Check the draft details and photo positions.')
    return writeShared(
      'save',
      items,
      draft.batch ? advanceBatch : closeEditor,
      true,
      hairPrefs,
      'collection',
      undefined,
      [p, ...remaining],
    )
  }
  // Validate the assembled editor draft before committing it to the shared inventory.
  if (!itemSchema.safeParse(p).success)
    return alert('Could not save this product. Check its category, shades and details.')
  const next = items.map((item) =>
    p.setId && item.collection === 'fashion' && item.setId === p.setId && item.setName !== p.setName
      ? { ...item, setName: p.setName }
      : item,
  )
  if (draft.current < 0) next.unshift(p)
  else next[draft.current] = p
  const addNext = submitter?.id === 'saveNext' && !!p.setId
  const again = submitter?.id === 'another' || submitter?.id === 'variant'
  writeShared(
    addNext ? 'saveNext' : 'save',
    next,
    draft.batch
      ? advanceBatch
      : addNext
        ? () => startPiece(p)
        : again
          ? () => continueEntry(submitter?.id === 'variant')
          : closeEditor,
    false,
    hairPrefs,
    draft.inboxId ? 'collection' : 'item',
    undefined,
    draft.inboxId ? remaining : undefined,
  )
}

export function closeEditor() {
  pauseBatch()
  useEditorDraft.setState({ open: false, batch: null })
}
export function removeProduct() {
  const draft = useEditorDraft.getState()
  if (draft.inboxId) {
    const { items, hairPrefs, inbox = [] } = currentInventory()
    if (confirm('Delete this shared draft and its photos from the inbox?'))
      writeShared(
        'remove',
        items,
        closeEditor,
        true,
        hairPrefs,
        'collection',
        undefined,
        inbox.filter((p) => p.uid !== draft.inboxId),
      )
    return
  }
  if (
    confirm(
      useNavigation.getState().world === 'fashion' ? 'Delete this fashion item?' : 'Delete this product?',
    )
  )
    writeShared(
      'remove',
      currentInventory().items.filter((_, i) => i !== draft.current),
      closeEditor,
    )
}

export function restock(p: Product, field: (typeof stockFields)[number] | 'restore') {
  const { items, hairPrefs } = currentInventory()
  if (useEditorDraft.getState().batch || isReadOnly() || !items.includes(p) || p.collection === 'fashion')
    return
  const updated = { ...p }
  if (field === 'restore') delete updated.archivedAt
  else updated[field] = (p[field] ?? 0) + 1
  const action =
    field === 'restore' ? 'Restore' : field === 'backupCount' ? 'Add one backup to' : 'Add one refill to'
  if (
    !confirm(
      action +
        ' ' +
        [p.brand, p.name, p.colourLabel].filter(Boolean).join(' ') +
        '? This closes the new draft without saving its photos or changes.',
    )
  )
    return
  writeShared(
    'save',
    items.map((item) => (item === p ? updated : item)),
    closeEditor,
    true,
    hairPrefs,
    'item',
  )
}
