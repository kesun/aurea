import { rgb, lab } from './colour.ts'
type Pixels = Pick<CanvasRenderingContext2D, 'canvas' | 'getImageData'>
export function samplePan(source: Pixels, x: number, y: number, r: number) {
  const { width: w, height: h } = source.canvas
  x = Math.max(0, Math.min(w - 1, Math.round(x)))
  y = Math.max(0, Math.min(h - 1, Math.round(y)))
  const left = Math.max(0, x - r),
    top = Math.max(0, y - r)
  const width = Math.min(w, x + r + 1) - left,
    height = Math.min(h, y + r + 1) - top
  const data = source.getImageData(left, top, width, height).data
  const bins = [0, 1, 2].map(() => new Uint32Array(256))
  const offsets = []
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      if ((left + i - x) ** 2 + (top + j - y) ** 2 > r * r) continue
      const k = 4 * (j * width + i)
      offsets.push(k)
      for (let c = 0; c < 3; c++) bins[c][data[k + c]]++
    }
  let centre = bins.map((hist) => {
    let n = 0
    return hist.findIndex((count) => (n += count) >= offsets.length / 2)
  })
  let support = 0
  for (let pass = 0; pass < 2; pass++) {
    let sum = [0, 0, 0],
      total = 0
    support = 0
    for (const k of offsets) {
      const d2 = (data[k] - centre[0]) ** 2 + (data[k + 1] - centre[1]) ** 2 + (data[k + 2] - centre[2]) ** 2
      const weight = 1 / (1 + (d2 / 1600) ** 2)
      if (d2 < 1600) support++
      total += weight
      for (let c = 0; c < 3; c++) sum[c] += weight * data[k + c]
    }
    centre = sum.map((v) => v / total)
  }
  const hex = (a: ArrayLike<number>) =>
    '#' + Array.from(a, (v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  const k = 4 * ((y - top) * width + x - left)
  return { balanced: hex(centre), direct: hex(data.slice(k, k + 3)), mixed: support < offsets.length * 0.65 }
}
export function validReference(c: unknown) {
  if (typeof c !== 'string' || !/^#[a-f0-9]{6}$/i.test(c)) return false
  const a = rgb(c),
    low = Math.min(...a),
    high = Math.max(...a)
  return low >= 40 && high < 249 && high / low <= 1.65
}
export function locateLumina(source: Pixels) {
  const { width: w, height: h } = source.canvas
  const pixels = source.getImageData(0, 0, w, h).data
  const light = new Uint8Array(w * h)
  for (let i = 0; i < light.length; i++)
    light[i] = (pixels[4 * i] + 2 * pixels[4 * i + 1] + pixels[4 * i + 2]) >> 2
  let detected = null
  // Match the three nested squares of a QR marker without reading its payload.
  for (const threshold of [135, 95, 175]) {
    const hits: { x: number; y: number; m: number; n: number }[] = []
    function finder(a: number, b: number, c: number, d: number, e: number) {
      const m = (a + b + c + d + e) / 7
      return (
        m >= 1.6 &&
        c > 2 * m &&
        c < 4 * m &&
        Math.min(a, b, d, e) > 0.42 * m &&
        Math.max(a, b, d, e) < 1.75 * m
      )
    }
    for (let y = 0; y < h; y++) {
      let a = 0,
        b = 0,
        c = 0,
        d = 0,
        last = 0
      for (let x = 1; x < w; x++) {
        const k = y * w + x
        if (light[k] < threshold === light[k - 1] < threshold) continue
        const e = x - last
        if (light[k] >= threshold && finder(a, b, c, d, e)) {
          const cx = Math.floor(x - e - d - c / 2),
            m = (a + b + c + d + e) / 7
          function run(start: number, step: number, dark: boolean) {
            let n = 0
            while (n < 5 * m && start >= 0 && start < h && light[start * w + cx] < threshold === dark) {
              n++
              start += step
            }
            return n
          }
          const u = run(y, -1, true),
            v = run(y + 1, 1, true)
          const top = run(y - u, -1, false),
            bottom = run(y + v + 1, 1, false)
          if (
            finder(run(y - u - top, -1, true), top, u + v, bottom, run(y + v + 1 + bottom, 1, true)) &&
            Math.abs((u + v) / 3 - m) < 0.55 * m
          ) {
            const cy = y + (v - u + 1) / 2
            const prev = hits.find((p) => Math.hypot(p.x - cx, p.y - cy) < m * 1.6)
            if (prev) {
              prev.x += (cx - prev.x) / ++prev.n
              prev.y += (cy - prev.y) / prev.n
            } else if (hits.length < 500) hits.push({ x: cx, y: cy, m, n: 1 })
          }
        }
        a = b
        b = c
        c = d
        d = e
        last = x
      }
    }
    const pts = hits
      .filter((p) => p.n >= 2)
      .sort((a, b) => b.n - a.n)
      .slice(0, 32)
    for (const o of pts)
      for (const r of pts) {
        const ux = r.x - o.x,
          uy = r.y - o.y,
          L = Math.hypot(ux, uy)
        if (L < 10 * o.m || L > 19 * o.m) continue
        for (const b of pts) {
          const vx = b.x - o.x,
            vy = b.y - o.y
          if (Math.hypot(vx + uy, vy - ux) > 0.28 * L) continue
          const pos = (x: number, y: number) => [
            Math.round(o.x + x * ux + y * vx),
            Math.round(o.y + x * uy + y * vy),
          ]
          const checks = [
            [-1.69, 0.88, 0, 2],
            [-0.81, 0.88, 2, 0],
            [-1.69, 1.76, 2, 1],
            [-0.8, 1.76, 1, 0],
            [0.1, 1.76, 0, 1],
            [0.1, 2.65, 0, 1],
            [1, 2.65, 0, 2],
          ]
          let score = 0
          for (const [a, d, i, j] of checks) {
            const [x, y] = pos(a, d)
            if (x < 0 || x >= w || y < 0 || y >= h) continue
            const k = 4 * (y * w + x)
            if (pixels[k + i] - pixels[k + j] > 19) score++
          }
          if (score < 6) continue
          // Search the large lower grey square for a flat, unclipped reference.
          const radius = Math.max(2, Math.round(L * 0.23))
          for (const t of [4.08, 4.38, 3.78]) {
            const [x, y] = pos(-1.25, t)
            if (x < radius || x >= w - radius || y < radius || y >= h - radius) continue
            const patch = samplePan(source, x, y, radius)
            const card = {
              x,
              y,
              radius,
              ref: null,
              contains(px: number, py: number) {
                const det = ux * vy - uy * vx
                const a = ((px - o.x) * vy - (py - o.y) * vx) / det,
                  b = ((py - o.y) * ux - (px - o.x) * uy) / det
                return a > -2.38 && a < 1.95 && b > -0.55 && b < 5.95
              },
            }
            if (!patch.mixed && validReference(patch.balanced)) return { ...card, ref: patch.balanced }
            // A confirmed card still needs masking even if its grey patch is unusable.
            if (score === checks.length) detected ??= card
          }
        }
      }
  }
  return detected
}
export function detectPans(
  source: Pixels,
  card?: { contains(x: number, y: number): boolean } | null,
  wide = false,
) {
  const { width: W, height: H } = source.canvas
  const pixels = source.getImageData(0, 0, W, H).data
  const step = Math.max(1, Math.round(Math.max(W, H) / 350))
  const w = Math.floor(W / step),
    h = Math.floor(H / step),
    n = w * h
  const values = new Float32Array(n * 3),
    seen = new Uint8Array(n)
  for (let k = 0; k < n; k++) {
    const x = (k % w) * step,
      y = Math.floor(k / w) * step
    if (card?.contains(x, y)) {
      seen[k] = 1
      continue
    }
    let r = 0,
      g = 0,
      b = 0
    for (let j = 0; j < step; j++)
      for (let i = 0; i < step; i++) {
        const l = ((y + j) * W + x + i) * 4
        r += pixels[l]
        g += pixels[l + 1]
        b += pixels[l + 2]
      }
    const count = step * step
    values[3 * k] = (r + 2 * g + b) / (4 * count)
    values[3 * k + 1] = (r - g) / count
    values[3 * k + 2] = (b - g) / count
  }
  // A stricter edge threshold separates embossed pans from reflective rims.
  const threshold = wide ? 7 : 12,
    minArea = wide ? 0.008 : 0.0018,
    maxAspect = wide ? 3 : 2
  const queue = new Int32Array(n),
    regions = []
  for (let k = 0; k < n; k++) {
    if (seen[k]) continue
    let count = 1,
      sx = 0,
      sy = 0,
      left = w,
      right = 0,
      top = h,
      bottom = 0
    queue[0] = k
    seen[k] = 1
    for (let i = 0; i < count; i++) {
      const p = queue[i],
        x = p % w,
        y = Math.floor(p / w)
      sx += x
      sy += y
      left = Math.min(x, left)
      right = Math.max(x, right)
      top = Math.min(y, top)
      bottom = Math.max(y, bottom)
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= n || seen[q] || Math.abs((q % w) - x) > 1) continue
        const a = 3 * p,
          b = 3 * q
        const diff =
          ((values[a] - values[b]) * 0.45) ** 2 +
          (values[a + 1] - values[b + 1]) ** 2 +
          (values[a + 2] - values[b + 2]) ** 2
        if (diff < threshold ** 2) {
          queue[count++] = q
          seen[q] = 1
        }
      }
    }
    const dx = right - left + 1,
      dy = bottom - top + 1
    if (
      count < n * minArea ||
      count > n * 0.24 ||
      !left ||
      !top ||
      right === w - 1 ||
      bottom === h - 1 ||
      Math.max(dx, dy) > maxAspect * Math.min(dx, dy) ||
      count / (dx * dy) < 0.34
    )
      continue
    regions.push({
      x: Math.round((sx / count + 0.5) * step),
      y: Math.round((sy / count + 0.5) * step),
      radius: Math.max(2, Math.round(0.26 * step * Math.min(dx, dy))),
    })
  }
  if (!regions.length && card && !wide) return detectPans(source, card, true)
  return regions
}
export function whiteTables(ref: string) {
  // Scale linear sRGB channels to the reference's original luminance.
  const linear = Array.from({ length: 256 }, (_, i) => {
    const v = i / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const [r, g, b] = rgb(ref).map((i) => linear[i])
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return [r, g, b].map((channel) =>
    Uint8ClampedArray.from(linear, (v) => {
      const t = (v * y) / channel
      return 255 * (t <= 0.0031308 ? 12.92 * t : 1.055 * t ** (1 / 2.4) - 0.055)
    }),
  )
}
export function adjustHex(hex: string, tables: Uint8ClampedArray[]) {
  return (
    '#' +
    rgb(hex)
      .map((v, i) => tables[i][v].toString(16).padStart(2, '0'))
      .join('')
  )
}
export function balanceCanvas(input: HTMLCanvasElement, output: HTMLCanvasElement, ref: string) {
  const image = input.getContext('2d')!.getImageData(0, 0, input.width, input.height)
  const [r, g, b] = whiteTables(ref),
    d = image.data
  for (let i = 0; i < d.length; i += 4) {
    d[i] = r[d[i]]
    d[i + 1] = g[d[i + 1]]
    d[i + 2] = b[d[i + 2]]
  }
  if (input !== output) {
    output.width = input.width
    output.height = input.height
  }
  output.getContext('2d')!.putImageData(image, 0, 0)
}

// Rank recurring colours near the centre. A flat border is usually the backdrop.
// Return real sample positions so balance and manual resampling work as for taps.
export function colourPoints(source: Pixels, card?: { contains(x: number, y: number): boolean } | null) {
  const { width, height } = source.canvas
  const pixels = source.getImageData(0, 0, width, height).data
  return colourGroups(pixels, width, height, card)
}

export function colourGroups(
  pixels: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  card?: { contains(x: number, y: number): boolean } | null,
) {
  const groups: { tone: number[]; count: number; edge: number; x: number; y: number; centre: number }[] = []
  const steps = 25
  for (let j = 0; j < steps; j++)
    for (let i = 0; i < steps; i++) {
      const u = (i + 0.5) / steps,
        v = (j + 0.5) / steps
      const x = Math.floor(u * width),
        y = Math.floor(v * height)
      if (card?.contains(x, y)) continue
      const offset = 4 * (y * width + x)
      const tone = lab('#' + [0, 1, 2].map((c) => pixels[offset + c].toString(16).padStart(2, '0')).join(''))
      const centre = Math.hypot(u - 0.5, v - 0.5)
      let g = groups.find(({ tone: t }) => Math.hypot(t[0] - tone[0], t[1] - tone[1], t[2] - tone[2]) < 0.085)
      if (!g) {
        g = { tone, count: 0, edge: 0, x, y, centre }
        groups.push(g)
      }
      if (!i || !j || i === steps - 1 || j === steps - 1) g.edge++
      else g.count++
      if (centre < g.centre) Object.assign(g, { centre, x, y })
    }
  const common = groups.filter((g) => g.count >= 12)
  const subject = common.filter((g) => g.edge < 25)
  return (subject.length ? subject : common)
    .sort((a, b) => b.count * (1 - b.centre) - a.count * (1 - a.centre))
    .slice(0, 3)
}
