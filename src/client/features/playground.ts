import { interiors, coverOf } from '../../shared/inventory.ts'
import { useLook } from '../stores/look.ts'
import { kinds } from './controls.ts'
import type { Product, Photo } from './types.ts'
import {
  falseLashes,
  isLashProduct,
  isClear,
  productTitle,
  surfaceFinish,
  lashRole,
  stylingBrow,
} from '../../domain/products.ts'

export const playKinds = kinds.filter((k) => k !== 'Fragrances')

export const lookKey = 'aurea-playground-2'

export function playSources(list: Product[], photos?: Map<string, Photo>) {
  photos?.clear()
  return list
    .filter((p) => playKinds.includes(p.kind) && (p.shades?.length || isClear(p) || p.kind === falseLashes))
    .map((p) => {
      const name = [p.brand, p.series, productTitle(p), p.colourLabel].filter(Boolean).join(' · ')
      if (p.archivedAt || p.setAside) return null
      const tiers = interiors(p)
      const exterior = coverOf(p) ? { photo: { src: coverOf(p) } } : null
      if (photos && exterior) photos.set(p.uid, exterior)
      return {
        kind: p.kind,
        name,
        format: p.format ?? '',
        finish: p.detail ?? '',
        surface: surfaceFinish(p),
        place: p.place,
        key: p.uid,
        shades: (isLashProduct(p.kind) && !p.shades.length
          ? [
              {
                uid: p.kind === falseLashes ? 'unshaded' : 'clear',
                c: null,
                f: surfaceFinish(p),
                tier: undefined,
                point: undefined,
              },
            ]
          : p.shades
        ).map((s, index) => {
          const key = p.uid + ':' + s.uid
          if (photos) {
            const photo = tiers[s.tier ?? 0]
            const source =
              p.shades.length > 1
                ? photo?.src
                  ? { photo, shade: s, shadeNumber: index + 1 }
                  : exterior
                : exterior
            if (source as Photo) photos.set(key, source as Photo)
          }
          if (p.kind === falseLashes) {
            return {
              key,
              kind: p.kind,
              name,
              format: p.format || '',
              role: p.lashPlacement === 'Lower' ? 'lowerLashes' : 'lashes',
              productKey: p.uid,
              place: p.place || '',
              detail: [p.format, p.detail].filter(Boolean).join(' · '),
              effect: p.detail,
              label: p.lashPlacement ?? 'Upper',
              c: s.c,
              finish: s.f === 'Unknown' ? '' : s.f,
            }
          }
          if (p.kind === 'Mascara') {
            const format = p.format || 'Regular mascara',
              role = lashRole(format)
            const detail = p.detail || ''
            return {
              key: key,
              kind: p.kind,
              name,
              format,
              role,
              detail,
              place: p.place || '',
              productKey: p.uid,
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
            tiers.length > 1 && s.point ? 'Interior ' + ((s.tier ?? 0) + 1) : '',
          ]
            .filter(Boolean)
            .join(' · ')
          return {
            key: key,
            productKey: p.uid,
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
export function restoreLook() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(lookKey) ?? 'null')
    if (Array.isArray(saved))
      useLook.setState({
        look: saved.filter(
          (x) =>
            x &&
            playKinds.includes(x.kind) &&
            typeof x.key === 'string' &&
            typeof x.place === 'string' &&
            typeof x.name === 'string' &&
            typeof x.detail === 'string' &&
            (/^#[0-9a-f]{6}$/i.test(x.c) || x.c === null),
        ),
      })
  } catch {}
}
