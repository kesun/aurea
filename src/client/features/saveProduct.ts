import { useWardrobeDraft } from '../stores/wardrobe.ts'
import { itemSchema } from '../../shared/inventory.ts'
import { $ } from './controls.ts'
import { session } from './session.ts'
import { clearFormat, settingKind, optionalShade } from '../../domain/products.ts'
import { editorPans, unitLabel, selectedScents } from './editorOptions.ts'
import type { Product } from './types.ts'
import { readStock, validStock, stockFields, stockLabel } from './stock.ts'
import { assignSet, isFashion, startPiece } from './wardrobe.ts'
import { scentKeys } from './options.ts'
import { saveStyle } from './attributes.ts'
import { rememberPlace } from './suggestions.ts'
import { writeShared } from './sync.ts'
export function bindSaveProduct() {
  $('product').onsubmit = (e) => {
    e.preventDefault()
    if (session.hubbyMode) return
    const scent = $('kind').value === 'Fragrances'
    const clearBrow = $('kind').value === 'Eyebrow' && $('format').value === 'Clear gel'
    const clear =
      !session.fashion &&
      !scent &&
      ($('colourless').checked || clearFormat($('kind').value, $('format').value))
    if (!session.fashion && !scent && !clear && session.choosing)
      return alert('Apply or cancel white balance before saving.')
    let shades = Array.from(
      $('entries').children,
      ({ children: a, point, raw, manual, tier, area, panName }, i) => ({
        tier,
        area,
        raw,
        manual,
        c: a[0].value,
        n: (editorPans() && panName.value.trim()) || unitLabel(i, $('entries').children.length, editorPans()),
        f: a[2].value,
        point,
      }),
    )
    if ($('kind').value === settingKind) for (const shade of shades) shade.f = $('detail').value || 'Unknown'
    if (clear && shades.length) {
      if (!confirm('Saving as clear removes the recorded shades. Keep the product photos and continue?'))
        return
      shades = []
    }
    if (
      !session.fashion &&
      !scent &&
      !clear &&
      !optionalShade($('kind').value, $('format').value) &&
      !shades.length
    )
      return alert('Sample the photo or add a shade first.')
    const p = {
      brand: $('brand').value.trim(),
      name: $('name').value.trim(),
      place: $('place').value.trim(),
      kind: $('kind').value,
      colourLabel: $('colourLabel').value.trim(),
      series: $('series').value.trim(),
      shades,
      cover: session.cover,
      format: $('format').value,
      detail: scent ? selectedScents().join(', ') : $('detail').value,
      openPhoto: session.tiers[0]?.src || '',
      whiteRef: session.tiers[0]?.whiteRef ?? null,
      extraPhotos: session.tiers.slice(1),
    } as Product

    if (!session.fashion) {
      const counts = readStock()
      if ($('setAside').checked) p.setAside = true
      if (!validStock(counts)) return alert('Enter whole numbers of zero or more for backups and refills.')
      for (const key of stockFields) if (counts[key]) p[key] = counts[key]
      if (session.current >= 0 && $('usedUp').checked) {
        if (
          !session.items[session.current].archivedAt &&
          stockLabel(p) &&
          !confirm(
            'This entry includes ' +
              stockLabel(p) +
              '. Archive the entire entry? To keep using a spare, cancel, untick Used up and reduce the spare count instead.',
          )
        )
          return
        p.archivedAt = session.items[session.current].archivedAt || Date.now()
      }
    }
    if (session.fashion) {
      delete p.series
      delete p.detail
      p.seasons = useWardrobeDraft.getState().seasons
      if (!assignSet(p)) return
      Object.assign(p, {
        collection: 'fashion',
        size: $('itemSize').value.trim(),
        material: $('material').value.trim(),
        shades: [],
        openPhoto: '',
        extraPhotos: [],
      })
    } else if (clear) {
      p.colourless = true
      if (p.kind !== settingKind && $('clearTexture').value)
        p.colourlessFinish = $('clearTexture').value as Product['colourlessFinish']
      if (clearBrow) p.colourLabel = ''
    } else if (scent) {
      if (
        session.current >= 0 &&
        session.items[session.current].kind !== 'Fragrances' &&
        !confirm('Changing to Fragrances removes the saved makeup shades and product photos. Continue?')
      )
        return
      Object.assign(p, { shades: [], openPhoto: '', whiteRef: null, extraPhotos: [], colourLabel: '' })
      for (const key of scentKeys) p[key] = $(key).value.trim()
    } else if (
      session.current >= 0 &&
      session.items[session.current].kind === 'Fragrances' &&
      !confirm('Changing category removes the saved fragrance details. Continue?')
    )
      return
    saveStyle(p, session.items[session.current])
    rememberPlace(p, session.items[session.current])
    // Validate the assembled editor draft before committing it to the shared inventory.
    if (!itemSchema.safeParse(p).success)
      return alert('Could not save this product. Check its category, shades and details.')
    const next = session.items.map((item) =>
      p.setId && isFashion(item) && item.setId === p.setId && item.setName !== p.setName
        ? { ...item, setName: p.setName }
        : item,
    )
    if (session.current < 0) next.unshift(p)
    else next[session.current] = p
    writeShared(
      next,
      e.submitter === $('saveNext') && p.setId ? () => startPiece(p) : undefined,
      false,
      session.hairPrefs,
      'item',
    )
  }

  $('remove').onclick = () => {
    if (confirm(session.fashion ? 'Delete this fashion item?' : 'Delete this product?'))
      writeShared(session.items.filter((_, i) => i !== session.current))
  }
}
