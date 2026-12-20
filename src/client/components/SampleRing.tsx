import { useLayoutEffect, useRef, useState } from 'react'
import type { Point } from '../features/types'

type Size = { width: number; height: number }
type Marker = { point: Point; radius: number; number?: number; selected?: boolean; matched?: boolean }
type Circle = { x: number; y: number; radius: number }

// Work in screen pixels. The photo scales, but the numbers and their outlines do not.
function placeLabels(circles: Circle[], { width, height }: Size, closeButton: boolean) {
  const placed: Point[] = []
  const margin = 14
  const reach = 24
  if (!circles.length || !width || !height) return []
  // A common offset keeps a regular palette legible even when rows are close together.
  const offset = Math.min(
    ...circles.map(({ x, y, radius }) =>
      Math.min(width - margin - x, height - margin - y, (radius + reach) * Math.SQRT1_2),
    ),
  )
  if (
    offset >= 10 &&
    circles.every(
      ({ x, y, radius }, i) =>
        offset * Math.SQRT2 >= radius + 8 &&
        !(closeButton && x + offset > width - 55 && y + offset < 55) &&
        circles.every(
          (other, j) =>
            i === j ||
            (Math.hypot(other.x - x, other.y - y) >= 28 &&
              Math.hypot(other.x - x - offset, other.y - y - offset) >= other.radius + 8),
        ),
    )
  )
    return circles.map(() => ({ dx: offset, dy: offset }))
  return circles.map(({ x, y, radius }) => {
    let best: Point | undefined
    let lowest = Infinity
    function consider(cx: number, cy: number) {
      if (cx < margin || cy < margin || cx > width - margin || cy > height - margin) return
      if (closeButton && cx > width - 55 && cy < 55) return
      if (placed.some(([a, b]) => Math.hypot(cx - a, cy - b) < 28)) return
      const distance = Math.hypot(cx - x, cy - y)
      let cost = Math.abs(distance - radius - reach)
      for (const ring of circles) {
        const overlap = ring.radius + 16 - Math.hypot(cx - ring.x, cy - ring.y)
        if (overlap > 0) cost += overlap * 4
      }
      if (cost < lowest) {
        best = [cx, cy]
        lowest = cost
      }
    }
    // Prefer the same corner across a grid before trying the other sides.
    for (let i = 0; i < 16 && lowest > 0.01; i++) {
      const angle = Math.PI / 4 + (i * Math.PI) / 8
      consider(x + Math.cos(angle) * (radius + reach), y + Math.sin(angle) * (radius + reach))
    }
    if (lowest > 1) {
      for (let cy = margin; cy <= height - margin; cy += 8)
        for (let cx = margin; cx <= width - margin; cx += 8)
          if (Math.abs(Math.hypot(cx - x, cy - y) - radius - reach) < lowest) consider(cx, cy)
    }
    const label = best ?? [x, y]
    placed.push(label)
    return { dx: label[0] - x, dy: label[1] - y }
  })
}
export function SampleRings({
  image,
  samples,
  closeButton = false,
}: {
  image: Size
  samples: Marker[]
  closeButton?: boolean
}) {
  const layer = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = layer.current!
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const scale = size.width / image.width
  const circles = samples.map(({ point: [x, y], radius }) => ({
    x: x * scale,
    y: (y * size.height) / image.height,
    radius: radius * scale,
  }))
  const labels = placeLabels(circles, size, closeButton)
  return (
    <div className="sampleLayer" aria-hidden="true" ref={layer}>
      {labels.length > 0 &&
        samples.map(({ number, selected, matched }, i) => {
          const { x, y, radius } = circles[i]
          const { dx, dy } = labels[i]
          const length = Math.hypot(dx, dy) - radius
          const compact = length < 20
          const gap = length - (compact ? 10 : 12)
          return (
            <span
              key={number ?? i}
              className={selected ? 'sampleRing selected' : matched ? 'sampleRing matched' : 'sampleRing'}
              style={{ left: x - radius, top: y - radius, width: 2 * radius, height: 2 * radius }}
            >
              {number !== undefined && (
                <>
                  {gap > 0 && (
                    <i
                      style={{
                        width: gap,
                        transform: 'rotate(' + Math.atan2(dy, dx) + 'rad) translateX(' + radius + 'px)',
                      }}
                    />
                  )}
                  <b
                    className={compact ? 'compact' : undefined}
                    style={{ left: radius + dx, top: radius + dy }}
                  >
                    {number}
                  </b>
                </>
              )}
            </span>
          )
        })}
    </div>
  )
}
