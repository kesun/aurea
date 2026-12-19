import { kinds, $, opts, alphabetical } from './controls.ts'
import { esc } from './catalog.ts'
import type { Product, Photo } from './types.ts'
import { isClear, productTitle, surfaceFinish, lashRole, stylingBrow } from '../../domain/products.ts'
import { session } from './session.ts'
import { families } from '../../engines/colour.ts'

export const playKinds = kinds.filter((k) => k !== 'Fragrances')

export const lookKey = 'aurea-playground'

export const attrText = (value: string) => esc(value).replaceAll('"', '&quot;')

export const shadePhotos = new Map()

export function playSources(list: Product[], photos?: Map<string, Photo>) {
  photos?.clear()
  const seen = new Map()
  return list
    .filter((p) => playKinds.includes(p.kind) && (p.shades?.length || isClear(p)))
    .map((p) => {
      const name = [p.brand, p.series, productTitle(p), p.colourLabel].filter(Boolean).join(' · ')
      // Keep existing saved look keys independent of the display fallback.
      const keyName = [p.brand, p.series, p.name?.trim() || p.kind, p.colourLabel].filter(Boolean).join(' · ')
      const base = JSON.stringify([p.kind, keyName, p.format, p.place])
      const copy = (seen.get(base) || 0) + 1
      seen.set(base, copy)
      // Reserve the copy number so identical products retain their look keys.
      if (p.archivedAt || p.setAside) return null
      const exterior = p.cover ? { photo: { src: p.cover } } : null
      if (photos && exterior) photos.set(JSON.stringify([base, copy]), exterior)
      return {
        kind: p.kind,
        name,
        format: p.format ?? '',
        finish: p.detail ?? '',
        surface: surfaceFinish(p),
        place: p.place,
        key: JSON.stringify([base, copy]),
        shades: (p.kind === 'Mascara' && !p.shades.length
          ? [{ c: null, f: surfaceFinish(p), tier: undefined, point: undefined }]
          : p.shades
        ).map((s, j) => {
          if (photos) {
            const photo = s.tier ? p.extraPhotos?.[s.tier - 1] : { src: p.openPhoto, whiteRef: p.whiteRef }
            const source = p.shades.length > 1 ? (photo?.src ? { photo, shade: s } : exterior) : exterior
            if (source as Photo) photos.set(JSON.stringify([base, copy, j, s.c]), source as Photo)
          }
          if (p.kind === 'Mascara') {
            const format = p.format || 'Regular mascara',
              role = lashRole(format)
            const detail = p.detail || ''
            return {
              key: JSON.stringify([base, copy, j, s.c]),
              kind: p.kind,
              name,
              format,
              role,
              detail,
              place: p.place || '',
              productKey: JSON.stringify([base, copy]),
              effect: p.detail,
              c: s.c,
              label: role === 'lashBase' ? 'Base' : role === 'lashTop' ? 'Top coat' : 'Mascara',
              finish: s.f === 'Unknown' ? '' : s.f,
            }
          }
          const finish = s.f === 'Unknown' ? '' : s.f
          const detail = [
            p.kind === 'Face primer' && p.detail,
            stylingBrow(p) && p.detail && p.detail + ' hold',
            finish,
            p.extraPhotos?.length && s.point ? 'Photo ' + ((s.tier ?? 0) + 1) : '',
          ]
            .filter(Boolean)
            .join(' · ')
          return {
            key: JSON.stringify([base, copy, j, s.c]),
            productKey: JSON.stringify([base, copy]),
            kind: p.kind,
            name,
            detail,
            place: p.place || '',
            finish,
            format: p.format ?? '',
            purpose: ['Aegyo sal', 'Face primer'].includes(p.kind) ? p.detail : undefined,
            c: s.c,
          }
        }),
      }
    })
    .filter((x) => x !== null)
}
export function bindPlayground() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(lookKey) ?? 'null')
    if (Array.isArray(saved))
      session.look = saved.filter(
        (x) =>
          x &&
          playKinds.includes(x.kind) &&
          typeof x.name === 'string' &&
          typeof x.detail === 'string' &&
          (/^#[0-9a-f]{6}$/i.test(x.c) || x.c === null),
      )
  } catch {}

  $('lookFamily').innerHTML =
    '<option value="">All colours</option>' + opts(alphabetical([...Object.keys(families), 'Clear']))

  $('lookDetails').open = typeof matchMedia !== 'function' || !matchMedia('(max-width:760px)').matches
}
