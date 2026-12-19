import type { XY, PanRow } from './types'
import { samplePan, whiteTables, adjustHex } from '../../engines/photography'
export type Proposal = ReturnType<typeof proposal>
export function proposal(original: HTMLCanvasElement, white: string | null, x: number, y: number, r: number) {
  const radius = Math.max(1, Math.round(r))
  const raw = samplePan(original.getContext('2d')!, x, y, radius).balanced
  return { x, y, radius, raw, c: white ? adjustHex(raw, whiteTables(white)) : raw }
}
export function gridPositions(
  a: XY,
  b: XY,
  rows: number,
  cols: number,
  canvas: { width: number; height: number },
) {
  const dx = cols > 1 ? (b.x - a.x) / (cols - 1) : 0,
    dy = rows > 1 ? (b.y - a.y) / (rows - 1) : 0
  if ((cols > 1 && dx < 3) || (rows > 1 && dy < 3)) return []
  const radius = Math.min(dx || Infinity, dy || Infinity, Math.min(canvas.width, canvas.height) * 0.22) * 0.22
  return Array.from({ length: rows * cols }, (_, i) => ({
    x: Math.round(a.x + dx * (i % cols)),
    y: Math.round(a.y + dy * Math.floor(i / cols)),
    radius,
  }))
}

export function paintReview(
  reviewCanvas: HTMLCanvasElement,
  display: HTMLCanvasElement,
  rows: PanRow[],
  tier: number,
  corners: XY[],
  proposals: Proposal[],
  selectedPan: number,
) {
  const reviewCtx = reviewCanvas.getContext('2d')!
  const scale = reviewCanvas.width / Math.max(1, reviewCanvas.getBoundingClientRect().width)
  reviewCtx.drawImage(display, 0, 0)
  function marker(x: number, y: number, r: number, label: string, active: boolean) {
    reviewCtx.beginPath()
    reviewCtx.arc(x, y, r, 0, 2 * Math.PI)
    reviewCtx.lineWidth = 4 * scale
    reviewCtx.strokeStyle = '#482832'
    reviewCtx.stroke()
    reviewCtx.lineWidth = 2 * scale
    reviewCtx.strokeStyle = active ? '#ffda80' : 'white'
    reviewCtx.stroke()
    reviewCtx.font = 'bold ' + 12 * scale + 'px sans-serif'
    reviewCtx.textAlign = 'center'
    reviewCtx.textBaseline = 'middle'
    reviewCtx.lineWidth = 3 * scale
    reviewCtx.strokeStyle = '#492331'
    reviewCtx.strokeText(label, x, y)
    reviewCtx.fillStyle = 'white'
    reviewCtx.fillText(label, x, y)
  }
  for (const row of rows) {
    if (row.tier === tier && row.point) marker(...row.point, 8 * scale, '✓', false)
  }
  if (corners.length) corners.forEach(({ x, y }) => marker(x, y, 10 * scale, '1', true))
  else proposals.forEach((p, i) => marker(p.x, p.y, p.radius, String(i + 1), i === selectedPan))
}
