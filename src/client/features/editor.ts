import { wornIn } from './collectionSelectors.ts'
import type { Product } from './types.ts'
import { session } from './session.ts'
import { $, kinds } from './controls.ts'
import { setSeasons, setOptions, updateSetChoice } from './wardrobe.ts'
import { stockFields, updateStockSummary } from './stock.ts'
import { isClear, clearFormat } from '../../domain/products.ts'
import { syncDetails, editorPans } from './editorOptions.ts'
import { loadStyle } from './attributes.ts'
import { scentKeys, editingBrowPans } from './options.ts'
import { showCover, switchTier } from './photos.ts'
import { entry, canvas, chooseWhite, balanceSelection, selectShade, shadeControls } from './sampling.ts'

export function edit(p?: Product, j = -1, matches: number[] = []) {
  if (session.hubbyMode && !p) return
  session.placePicked = false
  session.photoAction = p?.shades.length ? 'select' : 'add'
  session.current = session.items.indexOf(p!)
  $('product').reset()
  $('finishHelp').open = false
  $('bulkFinish').open = false
  $('entries').replaceChildren()
  session.focusIndex = j
  $('heading').textContent = session.hubbyMode ? 'View only' : p ? 'Edit product' : 'New product'
  $('remove').hidden = session.current < 0
  $('save').textContent = 'Save product'
  for (let k of ['name', 'brand', 'place', 'kind', 'colourLabel', 'series'])
    $(k).value = String(p?.[k] ?? (k === 'kind' ? (session.fashion ? 'Clothing' : kinds[0]) : ''))
  if (session.fashion) {
    $('heading').textContent = session.hubbyMode ? 'View only' : p ? 'Edit fashion item' : 'New fashion item'
    $('save').textContent = 'Save item'
    $('series').value = ''
    setSeasons(p ? wornIn(p) : [])
    setOptions($('setChoice'), session.wardrobeSets)
    $('setChoice').value = p?.setId || ''
    $('setDetails').open = !!p?.setId
    updateSetChoice()
  }
  $('remove').textContent = session.fashion ? 'Delete item' : 'Delete product'
  $('usedField').hidden = session.fashion || session.current < 0
  $('usedUp').checked = !!p?.archivedAt
  $('usedHelp').textContent = p?.archivedAt
    ? 'In the archive. Untick and save to restore this product.'
    : 'Move to the archive on save. Photos and shades are kept, but excluded from your collection and looks.'
  if (p?.archivedAt) {
    $('heading').textContent = 'Archived product'
  }
  $('usedUp').onchange = () => {
    $('save').textContent =
      $('usedUp').checked && !p?.archivedAt
        ? 'Archive'
        : !$('usedUp').checked && p?.archivedAt
          ? 'Restore'
          : 'Save product'
  }
  $('stock').hidden = session.fashion
  $('stock').open = false
  for (const key of stockFields) $(key).value = String(p?.[key] || '')
  updateStockSummary()
  $('itemSize').value = p?.size || ''
  $('material').value = p?.material || ''
  session.dismissHistory()
  $('setAside').checked = p?.setAside === true
  $('colourless').checked = !!p && isClear(p)
  $('clearTexture').value = p?.colourlessFinish || ''
  $('clearHelp').open = false
  syncDetails(p)
  loadStyle(p)
  for (const key of scentKeys) $(key).value = String(p?.[key] ?? '')
  session.editVersion++
  session.cover = p?.cover || ''
  showCover()
  session.tiers = p?.openPhoto
    ? [{ src: p.openPhoto, whiteRef: p.whiteRef }, ...(p.extraPhotos || []).map((t) => ({ ...t }))]
    : []
  p?.shades.forEach((s, i) => {
    entry(s, i === j)
    if (matches.includes(i)) $('entries').lastElementChild!.classList.add('matched')
  })
  switchTier(session.tiers[p?.shades[j]?.tier ?? 0] ? (p?.shades[j]?.tier ?? 0) : 0, false, j)
  for (const field of document.querySelectorAll<HTMLInputElement>('#product input,#product select'))
    field.disabled = session.hubbyMode
  $('colourless').disabled = session.hubbyMode || clearFormat($('kind').value, $('format').value)
  $('editor').showModal()
  $('editorBody').scrollTop = 0
}
export function bindEditor() {
  $('add').onclick = () => edit()
  $('more').onclick = () => {
    entry()
    ;($('entries').lastElementChild!.children[2] as HTMLElement).focus()
  }

  for (let id of ['inside', 'outside'])
    $(id).onchange = async (e) => {
      const version = session.editVersion
      let file = (e.target as HTMLInputElement).files![0]
      if (!file) return
      let url = URL.createObjectURL(file),
        img = new Image()
      $('save').disabled = true
      try {
        img.src = url
        await img.decode()
        let c = document.createElement('canvas'),
          scale = Math.min(1, 1400 / Math.max(img.width, img.height))
        c.width = img.width * scale
        c.height = img.height * scale
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        let data = c.toDataURL('image/jpeg', 0.85)
        if (version !== session.editVersion) return
        if (id === 'inside') {
          session.tiers.push({ src: data, whiteRef: null })
          await switchTier(session.tiers.length - 1, true)
        } else {
          session.cover = data
          showCover()
        }
      } catch {
        alert('Could not open this photo. Try a JPEG or a screenshot.')
      } finally {
        URL.revokeObjectURL(url)
        $('save').disabled = false
        ;(e.target as HTMLInputElement).value = ''
      }
    }

  canvas.onclick = (e) => {
    let b = canvas.getBoundingClientRect(),
      x = Math.floor(((e.clientX - b.left) * canvas.width) / b.width),
      y = Math.floor(((e.clientY - b.top) * canvas.height) / b.height)
    if (session.choosing) {
      chooseWhite(x, y)
      return
    }
    const rows = Array.from($('entries').children)
    if (session.photoAction === 'move' && rows[session.focusIndex]) {
      rows[session.focusIndex].tier = session.activeTier
      rows[session.focusIndex].point = [x, y]
      session.photoAction = 'select'
      balanceSelection()
      return
    }
    let nearest = null,
      limit =
        editingBrowPans() && session.photoAction === 'add'
          ? Math.max((8 * canvas.width) / b.width, 0.022 * Math.min(canvas.width, canvas.height))
          : Math.max((18 * canvas.width) / b.width, 0.055 * Math.min(canvas.width, canvas.height))
    for (const row of rows) {
      if (!row.point || row.tier !== session.activeTier) continue
      const d = Math.hypot(x - row.point[0], y - row.point[1])
      if (d <= limit) {
        nearest = row
        limit = d
      }
    }
    if (nearest) {
      const addingBrow = editingBrowPans() && session.photoAction === 'add'
      selectShade(nearest)
      if (addingBrow) {
        session.photoAction = 'add'
        shadeControls()
      }
      return
    }
    if (session.hubbyMode) return
    if (session.photoAction !== 'add' && rows.length) {
      $('tip').textContent = 'No saved point here. Select a shade by number or choose Add from photo.'
      return
    }
    session.focusIndex = $('entries').children.length
    entry({ c: '#000000', f: 'Unknown', tier: session.activeTier, point: [x, y] })
    if (!editorPans()) session.photoAction = 'select'
    balanceSelection()
  }
}
