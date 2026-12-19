import type { LookPick, Photo } from './types.ts'
import { shadePhotos, attrText } from './playground.ts'
import { lashMulti } from '../../domain/products.ts'
import { clearChip, $ } from './controls.ts'
import { finishIcon } from './controls.ts'
import { session } from './session.ts'
import { validReference, balanceCanvas } from '../../engines/photography.ts'
import { ring } from './sampling.ts'

// Style profiles describe placement, finish and relative contrast. Colours come from the inventory.

// Reuse the original shade key so the photo and selection stay linked.

// Compare the intended shade with a replacement, not with the base colour.

function photoFor(x: LookPick) {
  return (
    shadePhotos.get(x.key) || (x.format === lashMulti && shadePhotos.get(x.key.replace(/-(base|top)$/, '')))
  )
}

export function guideDetail(x: LookPick) {
  return (x.detail || '')
    .split(' · ')
    .filter((part: string) => part !== x.finish)
    .join(' · ')
}

export function lookSwatch(x: LookPick, i: number, detail = x.detail) {
  const chip = !x.c
    ? clearChip(x.finish)
    : '<i class=lookChip style="background:' + (x.c || 'transparent') + '">' + finishIcon(x.finish) + '</i>'
  const source = photoFor(x)
  if (!source || i < 0) return chip
  const extra =
    x === session.look[i].clearBrow ? 'clearBrow' : x === session.look[i].clearFinish ? 'clearFinish' : ''
  const label = attrText(
    'View ' +
      (source.shade ? 'interior' : 'exterior') +
      ' photo of ' +
      x.name +
      (!x.c ? ' (clear)' : '') +
      ' ' +
      (detail || ''),
  )
  return (
    '<button type="button" data-photo="' +
    i +
    '" data-extra="' +
    extra +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    chip +
    '</button>'
  )
}

let photoRequest = 0

export function openShadePhoto(x: LookPick) {
  return openProductPhoto(photoFor(x), () =>
    session.look.some((y) => y === x || y.clearBrow === x || y.clearFinish === x),
  )
}

export function exteriorFor(product: { key: string; productKey?: string; cover?: string }) {
  return product.cover
    ? { photo: { src: product.cover } }
    : shadePhotos.get(product.productKey || product.key)
}

export async function openProductPhoto(source?: Photo, stillCurrent?: () => boolean) {
  if (!source) return
  const { photo, shade } = source,
    dialog = $('shadePhoto'),
    surface = $('shadeCanvas')
  const request = ++photoRequest,
    img = new Image()
  img.src = photo.src
  try {
    await img.decode()
  } catch {
    if (request === photoRequest)
      alert('Unable to load the product photo. Check your connection and try again.')
    return
  }
  if (request !== photoRequest || !session.playing || !stillCurrent?.()) return
  surface.width = img.naturalWidth
  surface.height = img.naturalHeight
  const brush = surface.getContext('2d')!
  brush.drawImage(img, 0, 0)
  if (validReference(photo.whiteRef!)) balanceCanvas(surface, surface, photo.whiteRef!)
  if (shade?.point) {
    const radius = Math.max(
      1,
      Math.round(Math.min(surface.width, surface.height) * Number(shade.area || 0.038)),
    )
    ring(shade.point, radius, brush)
  }
  dialog.showModal()
}
export function bindLookPhotos(signal: AbortSignal) {
  $('shadePhoto').onclose = () => {
    photoRequest++
    $('shadeCanvas').width = 0
  }

  $('shadePhoto')
    .querySelector?.('button')
    ?.addEventListener('click', () => $('shadePhoto').close(), { signal })
}
