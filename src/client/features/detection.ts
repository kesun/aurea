import { shadeRows } from '../stores/shades.ts'
import type { XY, Reference } from './types.ts'
import { $ } from './controls.ts'
import { session } from './session.ts'
import { canvas, corrected, entry, draw } from './sampling.ts'
import { samplePan, adjustHex, whiteTables, locateLumina, detectPans } from '../../engines/photography.ts'

let proposals: ReturnType<typeof proposal>[] = [],
  corners: XY[] = [],
  gridPicking = false,
  drag: (XY & { startX: number; startY: number }) | null = null,
  selectedPan = -1

let reviewCanvas: HTMLCanvasElement, reviewCtx: CanvasRenderingContext2D

const reviewScale = () => reviewCanvas.width / Math.max(1, reviewCanvas.getBoundingClientRect().width)

function blocked(x: number, y: number) {
  if (reviewCard?.contains(x, y)) return true
  return shadeRows().some(
    (row) =>
      row.tier === session.activeTier &&
      row.point &&
      Math.hypot(row.point[0] - x, row.point[1] - y) < Math.min(canvas.width, canvas.height) * 0.06,
  )
}

function proposal(x: number, y: number, r: number) {
  const radius = Math.max(1, Math.round(r))
  const raw = samplePan(session.original.getContext('2d')!, x, y, radius).balanced
  return { x, y, radius, raw, c: session.whiteRef ? adjustHex(raw, whiteTables(session.whiteRef)) : raw }
}

function paintReview() {
  const scale = reviewScale()
  reviewCtx.drawImage(session.whiteRef ? corrected : session.original, 0, 0)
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
  for (const row of shadeRows()) {
    if (row.tier === session.activeTier && row.point) marker(...row.point, 8 * scale, '✓', false)
  }
  if (gridPicking) corners.forEach(({ x, y }) => marker(x, y, 10 * scale, '1', true))
  else proposals.forEach((p, i) => marker(p.x, p.y, p.radius, String(i + 1), i === selectedPan))
}

function reviewUI() {
  paintReview()
  const p = proposals[selectedPan]
  $('scanHint').textContent = gridPicking
    ? corners.length
      ? 'Tap the centre of the bottom-right pan.'
      : 'Set rows and columns, then tap the centre of the top-left pan.'
    : proposals.length
      ? 'Drag a circle to move it. Tap an empty spot to add a pan. Select a swatch to resize or remove it.'
      : 'No new pans selected. Tap the photo to add one or try Grid.'
  $('panSizes').hidden = !p || gridPicking
  $('scanGrid').hidden = !gridPicking
  $('acceptPans').disabled = gridPicking || !proposals.length
  $('acceptPans').textContent = 'Add ' + proposals.length + (proposals.length === 1 ? ' shade' : ' shades')
  $('scanChips').replaceChildren()
  if (gridPicking) return
  if (p) {
    $('panSize').max = String(Math.max(p.radius, Math.round(Math.min(canvas.width, canvas.height) * 0.12)))
    $('panSize').value = String(p.radius)
    $('dropPan').textContent = 'Remove ' + (selectedPan + 1)
  }
  proposals.forEach((pan, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = String(i + 1)
    b.style.setProperty('--swatch', pan.c)
    b.setAttribute('aria-pressed', String(i === selectedPan))
    b.onclick = () => {
      selectedPan = i
      reviewUI()
    }
    $('scanChips').append(b)
  })
}

let reviewCard: Reference = null

function scan(grid: boolean) {
  if (session.hubbyMode) return
  if (canvas.hidden || session.choosing) return
  if (!$('review').open) {
    $('scanHelp').open = false
    $('scanFinish').value = 'Unknown'
    $('review').showModal()
    $('reviewBody').scrollTop = 0
  }
  reviewCanvas.width = canvas.width
  reviewCanvas.height = canvas.height
  const source = session.original.getContext('2d')!
  reviewCard = locateLumina(source)
  gridPicking = grid
  corners = []
  drag = null
  proposals = []
  if (!grid) {
    const found = detectPans(source, reviewCard)
      .filter((p) => !blocked(p.x, p.y))
      .sort((a, b) => a.y - b.y)
    while (found.length) {
      const first = found.shift()!,
        batch = [first]
      while (found.length && found[0].y - first.y < first.radius * 2.4) batch.push(found.shift()!)
      for (const p of batch.sort((a, b) => a.x - b.x)) proposals.push(proposal(p.x, p.y, p.radius))
    }
  }
  selectedPan = proposals.length ? 0 : -1
  reviewUI()
}

function gridPositions(a: XY, b: XY, rows: number, cols: number) {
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

function reviewPoint(e: MouseEvent) {
  const b = reviewCanvas.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(canvas.width - 1, Math.round(((e.clientX - b.left) * canvas.width) / b.width))),
    y: Math.max(0, Math.min(canvas.height - 1, Math.round(((e.clientY - b.top) * canvas.height) / b.height))),
  }
}
export function bindDetection() {
  reviewCanvas = $('reviewPhoto')
  reviewCtx = reviewCanvas.getContext('2d')!
  $('autoPans').onclick = $('retryScan').onclick = () => scan(false)

  $('gridPans').onclick = $('retryGrid').onclick = () => scan(true)

  $('cancelScan').onclick = () => $('review').close()

  $('dropPan').onclick = () => {
    proposals.splice(selectedPan, 1)
    selectedPan = Math.min(selectedPan, proposals.length - 1)
    reviewUI()
  }

  $('panSize').oninput = (e) => {
    const p = proposals[selectedPan]
    proposals[selectedPan] = proposal(p.x, p.y, +(e.target as HTMLInputElement).value)
    reviewUI()
  }

  reviewCanvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    const { x, y } = reviewPoint(e)
    if (gridPicking) {
      const rows = +$('gridRows').value,
        cols = +$('gridCols').value
      if (![rows, cols].every((v) => Number.isInteger(v) && v >= 1 && v <= 20) || rows * cols > 100) {
        $('scanHint').textContent = 'Use 1 to 20 rows and columns, up to 100 pans.'
        return
      }
      if (!corners.length && rows * cols > 1) {
        corners.push({ x, y })
        reviewUI()
        return
      }
      const points = gridPositions(corners[0] || { x, y }, { x, y }, rows, cols)
      if (!points.length) {
        corners = []
        reviewUI()
        return
      }
      proposals = points.filter((p) => !blocked(p.x, p.y)).map((p) => proposal(p.x, p.y, p.radius))
      selectedPan = proposals.length ? 0 : -1
      gridPicking = false
      reviewUI()
      return
    }
    let best = Infinity,
      index = -1
    proposals.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < best && d < Math.max(p.radius, 13 * reviewScale())) {
        index = i
        best = d
      }
    })
    if (index < 0) {
      if (blocked(x, y)) {
        $('scanHint').textContent = 'This area contains a saved shade or the Lumina card.'
        return
      }
      index = proposals.push(proposal(x, y, Math.min(canvas.width, canvas.height) * 0.03)) - 1
    }
    selectedPan = index
    drag = { ...proposals[index], startX: x, startY: y }
    reviewCanvas.setPointerCapture(e.pointerId)
    reviewUI()
  }

  reviewCanvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    const p = reviewPoint(e)
    const x = Math.max(0, Math.min(canvas.width - 1, drag.x + p.x - drag.startX)),
      y = Math.max(0, Math.min(canvas.height - 1, drag.y + p.y - drag.startY))
    if (!blocked(x, y)) {
      Object.assign(proposals[selectedPan], { x, y })
      paintReview()
    }
  }

  reviewCanvas.onlostpointercapture = () => {
    if (!drag) return
    const p = proposals[selectedPan]
    drag = null
    if (p) proposals[selectedPan] = proposal(p.x, p.y, p.radius)
    reviewUI()
  }

  $('acceptPans').onclick = () => {
    if (gridPicking || !proposals.length) return
    session.focusIndex = shadeRows().length

    for (const p of proposals) {
      entry({
        f: $('scanFinish').value,
        c: p.c,
        raw: p.raw,
        point: [p.x, p.y],
        tier: session.activeTier,
        area: p.radius / Math.min(canvas.width, canvas.height),
      })
    }
    $('review').close()
    session.photoAction = 'select'
    draw()
  }
}
