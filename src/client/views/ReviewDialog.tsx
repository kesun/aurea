import { ScanButton } from '../components/ScanButton'
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { finishes } from '../features/controls'
import { FinishGuide } from '../components/FinishGuide'
import { Dialog } from '../components/Dialog'
import { useShades } from '../stores/shades'
import { makeShade } from '../features/sampling'
import type { XY } from '../features/types'
import { paintReview, gridPositions, proposal, type Proposal } from '../features/detection'
import { locateLumina, detectPans } from '../../engines/photography'
interface Props {
  original: HTMLCanvasElement
  display: HTMLCanvasElement
  white: string | null
  grid: boolean
  close: () => void
}
export function ReviewDialog({ original, display, white, grid, close }: Props) {
  const { rows, tier } = useShades()
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ start: XY; pan: Proposal } | null>(null)
  const size = Math.min(original.width, original.height)
  const card = useMemo(() => locateLumina(original.getContext('2d')!), [original])
  function blocked(x: number, y: number) {
    return (
      card?.contains(x, y) ||
      rows.some((r) => r.tier === tier && r.point && Math.hypot(r.point[0] - x, r.point[1] - y) < size * 0.06)
    )
  }
  function scan() {
    const found = detectPans(original.getContext('2d')!, card)
      .filter((p) => !blocked(p.x, p.y))
      .sort((a, b) => a.y - b.y)
    const result: Proposal[] = []
    while (found.length) {
      const first = found.shift()!,
        batch = [first]
      while (found.length && found[0].y - first.y < first.radius * 2.4) batch.push(found.shift()!)
      for (const p of batch.sort((a, b) => a.x - b.x))
        result.push(proposal(original, white, p.x, p.y, p.radius))
    }
    return result
  }
  const [pans, setPans] = useState(() => (grid ? [] : scan()))
  const [selected, select] = useState(0)
  const [corners, setCorners] = useState<XY[]>([])
  const [picking, setPicking] = useState(grid)
  const [error, setError] = useState('')
  const [height, setHeight] = useState('3'),
    [width, setWidth] = useState('4')
  const [finish, setFinish] = useState('Unknown')
  const active = pans[selected]
  useLayoutEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  useLayoutEffect(() => {
    paintReview(canvas.current!, display, rows, tier, corners, pans, selected)
  }, [display, rows, tier, corners, pans, selected])
  function retry(manual: boolean) {
    setPicking(manual)
    setCorners([])
    setError('')
    select(0)
    setPans(manual ? [] : scan())
    drag.current = null
  }
  function update(next: Proposal) {
    setPans(pans.map((p, i) => (i === selected ? next : p)))
  }
  const clamp = (n: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(n)))
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const b = e.currentTarget.getBoundingClientRect()
    return {
      x: clamp(((e.clientX - b.left) * original.width) / b.width, original.width),
      y: clamp(((e.clientY - b.top) * original.height) / b.height, original.height),
    }
  }
  function press(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button !== 0) return
    const start = point(e),
      { x, y } = start
    setError('')
    if (picking) {
      const h = Number(height),
        w = Number(width)
      if (![h, w].every((v) => Number.isInteger(v) && v >= 1 && v <= 20) || h * w > 100)
        return setError('Use 1 to 20 rows and columns, up to 100 pans.')
      if (!corners.length && h * w > 1) return setCorners([start])
      const points = gridPositions(corners[0] ?? start, start, h, w, original)
      setCorners([])
      if (!points.length) return
      setPans(
        points.filter((p) => !blocked(p.x, p.y)).map((p) => proposal(original, white, p.x, p.y, p.radius)),
      )
      select(0)
      setPicking(false)
      return
    }
    let best = Infinity,
      index = -1
    const tolerance = (13 * original.width) / e.currentTarget.getBoundingClientRect().width
    pans.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < best && d < Math.max(p.radius, tolerance)) {
        best = d
        index = i
      }
    })
    let pan = pans[index]
    if (index < 0) {
      if (blocked(x, y)) return setError('This area contains a saved shade or the Lumina card.')
      pan = proposal(original, white, x, y, size * 0.03)
      index = pans.length
      setPans([...pans, pan])
    }
    select(index)
    drag.current = { pan, start }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !e.isPrimary) return
    const { start, pan } = drag.current,
      p = point(e)
    const x = clamp(pan.x + p.x - start.x, original.width),
      y = clamp(pan.y + p.y - start.y, original.height)
    if (!blocked(x, y)) update(proposal(original, white, x, y, pan.radius))
  }
  function accept() {
    const added = pans.map((p) =>
      makeShade({ c: p.c, f: finish, raw: p.raw, point: [p.x, p.y], tier, area: p.radius / size }),
    )
    useShades.setState({ rows: [...rows, ...added], focus: rows.length, action: 'select' })
    close()
  }
  const hint = picking
    ? corners.length
      ? 'Tap the centre of the bottom-right pan.'
      : 'Set rows and columns, then tap the centre of the top-left pan.'
    : pans.length
      ? 'Drag a circle to move it. Tap an empty spot to add a pan. Select a swatch to resize or remove it.'
      : 'No new pans selected. Tap the photo to add one or try Grid.'
  return createPortal(
    <Dialog ref={dialog} id="review" aria-label="Review pans" onClose={close}>
      <div id="reviewActions">
        <div className="row">
          <h2>Review pans</h2>
          <button type="button" className="right" id="cancelScan" onClick={close}>
            Cancel
          </button>
        </div>
        <div className="row">
          <ScanButton type="button" id="retryScan" onClick={() => retry(false)}>
            Auto-detect
          </ScanButton>
          <button type="button" id="retryGrid" onClick={() => retry(true)}>
            Set grid
          </button>
          <button
            type="button"
            className="primary right"
            id="acceptPans"
            disabled={picking || !pans.length}
            onClick={accept}
          >
            Add {pans.length} {pans.length === 1 ? 'shade' : 'shades'}
          </button>
        </div>
      </div>
      <div id="reviewBody">
        <div id="scanGrid" hidden={!picking}>
          <div className="row">
            <label>
              Rows
              <input
                type="number"
                min="1"
                max="20"
                id="gridRows"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </label>
            <label>
              Columns
              <input
                type="number"
                min="1"
                max="20"
                id="gridCols"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
              />
            </label>
          </div>
        </div>
        <p id="scanHint" role="status">
          {error || hint}
        </p>
        <canvas
          ref={canvas}
          id="reviewPhoto"
          width={original.width}
          height={original.height}
          onPointerDown={press}
          onPointerMove={move}
          onLostPointerCapture={() => (drag.current = null)}
        />
        {active && !picking && (
          <div id="panSizes">
            <div className="row">
              <label>
                Sample radius
                <input
                  type="range"
                  min="1"
                  max={Math.max(active.radius, Math.round(size * 0.12))}
                  id="panSize"
                  value={active.radius}
                  onChange={(e) =>
                    update(proposal(original, white, active.x, active.y, e.target.valueAsNumber))
                  }
                />
              </label>
              <button
                type="button"
                id="dropPan"
                onClick={() => {
                  setPans(pans.filter((_, i) => i !== selected))
                  select(Math.max(0, Math.min(selected, pans.length - 2)))
                }}
              >
                Remove {selected + 1}
              </button>
            </div>
          </div>
        )}
        <label id="scanFinishLabel">
          Finish for new shades
          <select id="scanFinish" value={finish} onChange={(e) => setFinish(e.target.value)}>
            {['Unknown', ...finishes.filter((f) => f !== 'Unknown')].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <FinishGuide id="scanHelp" />
        <div id="scanChips">
          {pans.map((pan, i) => (
            <button
              type="button"
              key={i}
              style={{ '--swatch': pan.c } as CSSProperties}
              aria-pressed={selected === i}
              onClick={() => select(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <small>
          Check marks indicate saved positions in this photo. Review the numbered pans before adding. Save the
          product to keep them.
        </small>
      </div>
    </Dialog>,
    document.body,
  )
}
