import { useShades } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { browPans } from '../../domain/products'
import type { Tier } from './types'
export async function readImage(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1400 / Math.max(img.width, img.height))
    canvas.width = img.width * scale
    canvas.height = img.height * scale
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function selectTier(tier: number, tiers: Tier[] = useShades.getState().tiers) {
  const { kind, format } = useEditorDraft.getState()
  const focus = useShades.getState().rows.findIndex((r) => r.point && r.tier === tier)
  useShades.setState({
    tier,
    tiers,
    focus,
    action: focus < 0 || browPans(kind, format) ? 'add' : 'select',
    choosing: false,
  })
}
export function removeTier(index: number) {
  if (!confirm('Remove photo ' + (index + 1) + '? Its shades will stay, without photo positions.')) return
  const { tiers, tier, rows } = useShades.getState()
  const remaining = tiers.filter((_, i) => i !== index)
  useShades.setState({
    rows: rows.map((r) =>
      r.tier === index
        ? { ...r, tier: 0, point: undefined }
        : r.tier > index
          ? { ...r, tier: r.tier - 1 }
          : r,
    ),
  })
  selectTier(Math.max(0, Math.min(tier - Number(index < tier), remaining.length - 1)), remaining)
}
export function fabricColour(img: HTMLImageElement, clientX: number, clientY: number) {
  const b = img.getBoundingClientRect()
  const x = ((clientX - b.left) / b.width) * img.naturalWidth
  const y = ((clientY - b.top) / b.height) * img.naturalHeight
  const tile = document.createElement('canvas')
  tile.width = tile.height = 9
  const ctx = tile.getContext('2d')!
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
  return (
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
  )
}
