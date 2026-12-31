import { photoMaxEdge } from '../../shared/inventory.ts'
import { isReadOnly } from '../stores/connection'
import { useShades } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { browPans } from '../../domain/products'
import type { PanRow, Tier } from './types'
async function readImage(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, photoMaxEdge / Math.max(img.width, img.height))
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
export function photoLabel(fashion: boolean, index: number) {
  if (index === -1) return fashion ? 'Item' : 'Exterior'
  return (fashion ? 'Swatch ' : 'Interior ') + (index + 1)
}
export function removeTier(index: number, isWardrobe: boolean) {
  if (
    !confirm(
      'Remove ' +
        photoLabel(isWardrobe, index).toLowerCase() +
        '? Sampled colours will stay without their photo positions.',
    )
  )
    return
  const { tiers, tier, rows, removed } = useShades.getState()
  const remaining = tiers.filter((_, i) => i !== index)
  function remap(row: PanRow) {
    if (row.tier === index) return { ...row, tier: 0, point: undefined }
    return row.tier > index ? { ...row, tier: row.tier - 1 } : row
  }
  useShades.setState({
    rows: rows.map(remap),
    removed: removed && { ...removed, row: remap(removed.row) },
  })
  const next =
    tier === -1 || (!remaining.length && useEditorDraft.getState().cover)
      ? -1
      : Math.max(0, Math.min(tier - Number(index < tier), remaining.length - 1))
  selectTier(next, remaining)
}

export async function attachPhoto(file: File, cover: boolean) {
  const { version, uploading } = useShades.getState()
  if (uploading || isReadOnly()) return false
  const current = () => version === useShades.getState().version && useEditorDraft.getState().open
  useShades.setState({ uploading: true })
  try {
    const src = await readImage(file)
    if (!current() || isReadOnly()) return false
    if (cover) {
      useEditorDraft.setState({ cover: src })
      selectTier(-1)
    } else {
      const { tiers } = useShades.getState()
      useShades.setState({ scan: src })
      selectTier(tiers.length, [...tiers, { src, whiteRef: null }])
    }
    return true
  } catch {
    if (current()) alert('Could not open ' + file.name + '. Try a JPEG or a screenshot.')
    return false
  } finally {
    if (current()) useShades.setState({ uploading: false })
  }
}
