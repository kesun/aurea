import { freshID } from './identity'
import { useShades } from '../stores/shades'
import type { PanRow, Point } from './types'
import { whiteTables, adjustHex } from '../../engines/photography'
export function samplingTip(
  readOnly: boolean,
  loaded: boolean,
  choosing: boolean,
  action: string,
  pans: boolean,
) {
  return readOnly
    ? !loaded
      ? ''
      : 'Select a shade to locate it in the photo.'
    : choosing
      ? ''
      : !loaded
        ? 'Select a shade below to edit its colour or finish.'
        : action === 'move'
          ? 'Tap the photo to replace the selected colour. The finish stays the same.'
          : !pans
            ? action === 'add'
              ? 'Tap a swatch to sample a shade.'
              : 'Select a shade and use Resample to change its colour.'
            : action === 'add'
              ? 'Tap a new pan to add it. Tap an existing pan to select it.'
              : 'Tap a pan or its number to select it. Choose Resample to change its colour.'
}

let nextShadeId = 0
export function makeShade(
  s: {
    uid?: string
    c: string
    f: string
    n?: string
    point?: Point | null
    tier?: number
    area?: number
    manual?: boolean
    raw?: string
  } = { c: '#bc7772', f: 'Unknown' },
  matched = false,
) {
  const row: PanRow = {
    id: ++nextShadeId,
    uid: s.uid ?? freshID(),
    c: s.c,
    f: s.f,
    n: /^(Pan|Shade) [0-9]+$/.test(s.n || '') ? '' : s.n || '',
    point: s.point ?? undefined,
    tier: s.tier ?? 0,
    manual: s.manual === true,
    matched,
    marked: false,
    raw: typeof s.raw === 'string' && /^#[a-f0-9]{6}$/i.test(s.raw) ? s.raw : undefined,
    area:
      typeof s.area === 'number' && Number.isFinite(s.area) && s.area > 0 && s.area <= 0.13 ? s.area : 0.038,
  }

  return row
}
export function entry() {
  const row = makeShade()
  useShades.setState(({ rows }) => ({ rows: [...rows, row] }))
  return row
}
export function selectShade(row: PanRow) {
  useShades.setState(({ rows, tiers, tier, choosing }) => ({
    choosing: choosing && (!row.point || row.tier === tier),
    focus: rows.findIndex((x) => x.id === row.id),
    action: 'select',
    tier: row.point && tiers[row.tier] ? row.tier : tier,
  }))
}
export function removeShade(id: number) {
  useShades.setState(({ rows }) => ({ rows: rows.filter((r) => r.id !== id), focus: -1, action: 'select' }))
}
export function balancedRows(rows: PanRow[], tier: number, ref: string | null) {
  const tables = ref && whiteTables(ref)
  return rows.map((row) => {
    if (row.tier !== tier || !row.point || row.manual) return row
    const raw = row.raw ?? row.c
    return { ...row, raw, c: tables ? adjustHex(raw, tables) : raw }
  })
}
export function ring(point: Point, radius: number, ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  ctx.arc(...point, radius, 0, 2 * Math.PI)
  ctx.lineWidth = Math.max(2, radius * 0.16)
  ctx.strokeStyle = '#432732'
  ctx.stroke()
  ctx.lineWidth /= 2
  ctx.strokeStyle = 'white'
  ctx.stroke()
}
