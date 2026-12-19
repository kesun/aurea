import type { Shade } from '../../shared/inventory.ts'
import { session } from './session.ts'
import { galleryViews } from './grid.ts'
import type { Product } from './types.ts'
import { isFashion, wardrobeCard } from './wardrobe.ts'
import { settingKind, usesPans } from '../../domain/products.ts'
import { reflectiveFinishes } from '../../engines/makeup.ts'
import { $ } from './controls.ts'
import { render } from './collection.ts'

export const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function matchList(shades: Pick<Shade, 'c' | 'n'>[], showCount: boolean) {
  if (!shades.length) return ''
  const count = showCount
    ? '<b>' + shades.length + (shades.length === 1 ? ' match' : ' matches') + '</b>'
    : ''
  return (
    count +
    shades
      .map(
        (s) =>
          '<i role="img" aria-label="' +
          esc(s.n).replaceAll('"', '&quot;') +
          '" style="--swatch:' +
          s.c +
          '"></i>',
      )
      .join('')
  )
}

export function updateGridPhoto(img: HTMLImageElement) {
  const next = gridPhoto(img.dataset.original!)
  if (img.getAttribute('src') !== next) img.src = next
}

export function gridPhoto(src: string) {
  const size = session.selecting || galleryViews[session.fashion ? 2 : 0] ? 400 : 600
  return src.replace(/^\/photo\/([a-f0-9]{64})$/, '/thumb/' + size + '/$1')
}

export function art(p: Product, j?: number, matches?: number[]) {
  if (p.kind === 'Fragrances' && !p.cover) return '<div class=bottle aria-hidden="true"></div>'
  let s = p.shades[j!],
    a = p.shades.slice(0, 12),
    cols = Math.min(4, a.length),
    w = Math.min(37, Math.floor(134 / Math.ceil(a.length / cols)) - 6)
  if (p.cover || p.openPhoto) {
    const original = p.cover || p.openPhoto,
      src = gridPhoto(original)
    const fallback = src === original ? '' : ' data-original="' + original + '"'
    return (
      '<img class=photoPending loading=lazy decoding=async alt="Product" src="' +
      src +
      '"' +
      fallback +
      '><span class=photoSheen aria-hidden="true"></span>'
    )
  }
  if (isFashion(p)) return wardrobeCard(p.kind)
  if ((p.kind === 'Eyebrow' || p.kind === 'Mascara') && !s)
    return '<div class=bottle aria-hidden="true"></div>'
  if (p.kind === settingKind && !s)
    return /spray/i.test(p.format || '')
      ? '<div class=bottle aria-hidden="true"></div>'
      : '<div class="pan blush" style="--c:var(--nacre)"></div>'
  if (!usesPans(p.kind, p.format) && !(p.kind === 'Lip' && (!p.format || p.format === 'Lipstick')))
    return '<div class=shadeDisc style="--c:' + s.c + '"></div>'
  if (a.length === 1 || p.kind === 'Lip')
    return '<div class="pan ' + (p.kind === 'Lip' ? 'lip' : 'blush') + '" style="--c:' + s.c + '"></div>'
  return (
    '<div class=case style="grid-template-columns:repeat(' +
    cols +
    ',' +
    w +
    'px)">' +
    a
      .map(
        (x, i) =>
          '<div class="pan ' +
          (reflectiveFinishes.includes(x.f) ? 'shine ' : '') +
          '" style="height:' +
          w +
          'px;--c:' +
          x.c +
          (matches!.includes(i) ? ';outline:2px solid white' : '') +
          '"></div>',
      )
      .join('') +
    '</div>'
  )
}

export const filterKey = (value: unknown) =>
  String(value ?? '')
    .trim()
    .toLowerCase()

export function filterOptions(
  id: 'brandFilter' | 'seriesFilter' | 'placeFilter',
  label: string,
  values: string[],
) {
  const select = $(id),
    selected = select.value
  const labels = [label, ...values]
  if (
    select.options?.length === labels.length &&
    labels.every((name, i) => select.options[i].textContent === name)
  )
    return selected
  const options = labels.map((name, i) => {
    const option = document.createElement('option')
    option.textContent = name
    option.value = i ? filterKey(name) : ''
    return option
  })
  select.replaceChildren(...options)
  select.value = options.some((o) => o.value === selected) ? selected : ''
  return select.value
}
export function bindCatalog(signal: AbortSignal) {
  // Rotate only tall photos in wide cards. A near-square frame needs little cropping.
  if (typeof window !== 'undefined') {
    $('grid').addEventListener(
      'load',
      (event) => {
        const img = event.target as HTMLImageElement
        if (!img.matches('.art > img')) return
        img.classList.toggle('portrait', img.naturalHeight > img.naturalWidth * 1.1)
        img.classList.remove('photoPending')
        img.nextElementSibling?.remove()
      },
      { capture: true, signal },
    )
    $('grid').addEventListener(
      'error',
      (event) => {
        const img = event.target as HTMLImageElement
        if (!img.matches('.art > img')) return
        if (img.dataset.original) {
          img.src = img.dataset.original
          delete img.dataset.original
          return
        }
        const message = document.createElement('span')
        message.className = 'photoMissing'
        message.textContent = 'Photo unavailable'
        img.parentElement!.replaceChildren(message)
      },
      { capture: true, signal },
    )
  }

  $('brandFilter').onchange = $('seriesFilter').onchange = $('placeFilter').onchange = () => render()
}
