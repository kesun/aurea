import { shadeRows, useShades } from '../stores/shades.ts'
import { useEditorDraft } from '../stores/editor.ts'
import { $ } from './controls.ts'
import { session } from './session.ts'
import { ctx, updateBalance, resetPicker, canvas, shadeControls } from './sampling.ts'
import { addColour } from './attributes.ts'
import { validReference, locateLumina } from '../../engines/photography.ts'
import { editingBrowPans } from './options.ts'

function photoX(label: string, remove: () => void) {
  const x = document.createElement('button')
  x.type = 'button'
  x.className = 'photoX'
  x.textContent = String.fromCharCode(215)
  x.title = label
  x.setAttribute('aria-label', label)
  x.onclick = remove
  return x
}

export function showCover() {
  $('caseAdd').hidden = !!session.cover
  $('preview').replaceChildren()
  if (!session.cover) return
  const img = new Image()
  img.src = session.cover
  img.alt = session.fashion ? 'Fashion item' : 'Product packaging'
  if (session.fashion && !session.hubbyMode) {
    const hint = document.createElement('small')
    hint.textContent = 'Tap the photo to add up to five colours. Pick the main colour first.'
    img.style.cursor = 'crosshair'
    img.onclick = (e) => {
      if (session.hubbyMode || !img.naturalWidth) return
      if (useEditorDraft.getState().colours.length >= 5) {
        hint.textContent = 'Remove a colour in Style & details to pick another.'
        return
      }
      const rect = img.getBoundingClientRect()
      const tile = document.createElement('canvas')
      tile.width = tile.height = 9
      const ctx = tile.getContext('2d')!
      const x = ((e.clientX - rect.left) / rect.width) * img.naturalWidth
      const y = ((e.clientY - rect.top) / rect.height) * img.naturalHeight
      ctx.drawImage(
        img,
        Math.max(0, Math.min(img.naturalWidth - 9, x - 4)),
        Math.max(0, Math.min(img.naturalHeight - 9, y - 4)),
        9,
        9,
        0,
        0,
        9,
        9,
      )
      const pixels = ctx.getImageData(0, 0, 9, 9).data
      const colour =
        '#' +
        [0, 1, 2]
          .map((i) =>
            pixels
              .filter((_, j) => j % 4 === i)
              .sort()[40]
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
      addColour(colour)
      $('styleEditor').open = true
      hint.textContent =
        'Added ' + colour + ' · ' + useEditorDraft.getState().colours.length + ' of 5 colours'
    }
    $('preview').append(hint)
  }
  $('preview').append(
    img,
    photoX(session.fashion ? 'Remove item photo' : 'Remove packaging photo', () => {
      session.cover = ''
      showCover()
    }),
  )
}

export function showTiers() {
  $('tiers').replaceChildren()
  session.tiers.forEach((t, i) => {
    const box = document.createElement('div'),
      button = document.createElement('button'),
      img = new Image()
    box.className = 'tier'
    button.type = 'button'
    button.setAttribute('aria-pressed', String(i === session.activeTier))
    img.src = t.src
    img.alt = ''
    button.append(img, 'Photo ' + (i + 1))
    button.onclick = () => {
      if (i !== session.activeTier) switchTier(i)
    }
    box.append(
      button,
      photoX('Remove photo ' + (i + 1), () => {
        if (!confirm('Remove photo ' + (i + 1) + '? Its shades will stay, without photo positions.')) return
        session.tiers.splice(i, 1)
        useShades.setState(({ rows }) => ({
          rows: rows.map((row) =>
            row.tier === i
              ? { ...row, point: undefined, tier: 0 }
              : row.tier > i
                ? { ...row, tier: row.tier - 1 }
                : row,
          ),
        }))
        switchTier(
          Math.max(
            0,
            Math.min(session.activeTier - (i < session.activeTier ? 1 : 0), session.tiers.length - 1),
          ),
        )
      }),
    )
    $('tiers').append(box)
  })
  const active = $('tiers').children[session.activeTier]
  if (active)
    $('tiers').scrollLeft =
      (active as HTMLElement).offsetLeft - ($('tiers').firstChild as HTMLElement).offsetLeft
}

export async function switchTier(i: number, scan = false, selected = -1) {
  session.activeTier = i
  const t = session.tiers[i]
  session.openPhoto = t?.src || ''
  session.whiteRef = validReference(t?.whiteRef) ? t.whiteRef! : null
  const rows = shadeRows()
  session.focusIndex = selected >= 0 ? selected : rows.findIndex((row) => row.point && row.tier === i)
  session.photoAction = session.focusIndex < 0 || editingBrowPans() ? 'add' : 'select'
  showTiers()
  await showOpen(scan)
}

function findCard() {
  const found = locateLumina(session.original.getContext('2d')!)
  if (!found) {
    $('wbInfo').textContent = 'Lumina card not detected. Use Manual balance and tap the large grey square.'
    return
  }
  if (!found.ref) {
    $('wbInfo').textContent =
      'Lumina card found, but the grey patch is unreliable. Colours unchanged. Try even lighting or use Manual balance.'
    return
  }
  session.choosing = true
  session.pendingRef = found.ref
  updateBalance(
    'Lumina preview · Check the ring is inside the large grey patch. Apply balance or cancel to keep the previous colours.',
  )
  ctx.beginPath()
  ctx.arc(found.x, found.y, found.radius, 0, Math.PI * 2)
  ctx.strokeStyle = '#482138'
  ctx.lineWidth = Math.max(3, found.radius * 0.24)
  ctx.stroke()
  ctx.strokeStyle = 'white'
  ctx.lineWidth /= 2
  ctx.stroke()
}

async function showOpen(scan = false) {
  const load = ++session.loadVersion
  session.choosing = false
  session.pendingRef = null
  $('wb').hidden = true
  resetPicker()
  canvas.hidden = true
  shadeControls()
  if (!session.openPhoto) return
  let img = new Image()
  img.src = session.openPhoto
  try {
    await img.decode()
  } catch {
    if (load === session.loadVersion)
      $('tip').textContent = 'Photo unavailable. Check your connection and reopen this product.'
    return
  }
  if (load !== session.loadVersion) return
  session.original.width = canvas.width = img.width
  session.original.height = canvas.height = img.height
  session.original.getContext('2d')!.drawImage(img, 0, 0)
  canvas.hidden = false
  $('wb').hidden = false
  updateBalance()
  if (scan) findCard()
}
export function bindPhotos() {
  $('lumina').onclick = findCard
}
