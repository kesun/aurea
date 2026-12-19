import { balancedRows, makeShade } from '../../src/client/features/sampling'
import { gridPositions } from '../../src/client/features/detection'
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { samplePan, detectPans, whiteTables, validReference, adjustHex } from '../../src/engines/photography'
import {
  shadeGap as gap,
  orderGradient as gradient,
  colourFamily as classify,
  families,
} from '../../src/engines/colour'
test('sampling rejects mixed colours and handles rims, reflections and clipped corners', () => {
  function sample(pixel, x = 20, y = 20) {
    return samplePan(
      {
        canvas: { width: 41, height: 41 },
        getImageData(l, t, w, h) {
          assert(l >= 0 && t >= 0 && l + w <= 41 && t + h <= 41)
          const data = new Uint8ClampedArray(w * h * 4)
          for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) data.set(pixel(l + i, t + j), 4 * (j * w + i))
          return { data }
        },
      },
      x,
      y,
      20,
    )
  }
  const rose = [186, 94, 113]
  for (const spot of [
    [30, 15, 20],
    [255, 255, 255],
  ]) {
    const result = sample((x, y) => (Math.hypot(x - 20, y - 20) < 9 ? spot : rose))
    assert.equal(result.balanced, '#ba5e71')
    assert.notEqual(result.direct, result.balanced)
  }
  assert.equal(sample((x) => (x < 10 ? [20, 20, 20] : rose)).balanced, '#ba5e71')
  assert.equal(sample(() => rose, 0, 0).balanced, '#ba5e71')
  assert(sample((x) => (x < 20 ? [20, 20, 20] : rose)).mixed)
  for (const c of ['#cdaf91', '#8ea2bd', '#999999']) {
    assert(validReference(c))
    const neutral = adjustHex(c, whiteTables(c))
    assert.equal(new Set(neutral.slice(1).match(/../g)).size, 1)
  }
  assert(!validReference('#669cb8'))
  assert(validReference('#9ca7a6'))
  assert(!validReference('#4499dc'))
  for (const c of ['#ffffff', '#120f11', '#f94b50', null]) assert(!validReference(c))
})
test('detects pans and excludes the reference card', () => {
  const pixels = new Uint8ClampedArray(350 * 250 * 4)
  for (let y = 0; y < 250; y++)
    for (let x = 0; x < 350; x++) {
      if (x % 85 >= 15 && x % 85 < 70 && y % 80 >= 15 && y % 80 < 70)
        pixels.set([180, 120, 90, 255], 4 * (350 * y + x))
    }
  const source = { canvas: { width: 350, height: 250 }, getImageData: () => ({ data: pixels }) }
  assert.equal(detectPans(source, null).length, 12)
  assert.equal(detectPans(source, { contains: (x) => x > 255 }).length, 9)
})
test('colour boundaries and gradient ordering', () => {
  for (const [name, c] of Object.entries(families)) assert.equal(classify(c), name)
  for (const c of ['#c59978', '#784737', '#432414']) assert.equal(classify(c), 'Brown')
  for (const [colour, expected] of Object.entries({
    '#ebd7b1': 'Yellow',
    '#88af90': 'Green',
    '#f9818b': 'Pink',
    '#b482b3': 'Purple',
    '#b06987': 'Pink',
    '#8b7dc1': 'Purple',
    '#ffe4b5': 'Yellow',
    '#d4af37': 'Yellow',
    '#ffff00': 'Yellow',
    '#ffdab9': 'Orange',
    '#ffb347': 'Orange',
    '#ffa500': 'Orange',
    '#0000ff': 'Blue',
    '#ff0000': 'Red',
    '#00ff00': 'Green',
    '#eeeeee': 'Neutral',
  }))
    assert.equal(classify(colour), expected, colour)
  const lch = (hue, chroma = 0.1) => ({ hue, chroma, lightness: 0.5 })
  assert(gap(lch(359), lch(1)) < gap(lch(359), lch(350)))
  assert.equal(gap(lch(0, 0), lch(180, 0)), 0)
  const ramp = [0.74, 0.66, 0.63, 0.61, 0.52, 0.43, 0.36, 0.33, 0.26].map((lightness, i) => ({
    lightness,
    chroma: i % 2 ? 0.21 : 0.05,
    hue: 10,
    index: i,
  }))
  gradient(ramp)
  assert.equal(ramp[0].lightness, 0.74)
  assert.equal(new Set(ramp.map((t) => t.index)).size, 9)
  for (const [i, tile] of ramp.entries()) {
    for (const later of ramp.slice(i + 1)) assert(later.lightness - tile.lightness <= 0.05)
  }
})

test('white balance always starts from the original sample and respects manual colours and tiers', () => {
  const sample = { c: '#ba5e71', f: 'Unknown', point: [42, 42] }
  const rows = [makeShade(sample), makeShade({ ...sample, manual: true }), makeShade({ ...sample, tier: 1 })]
  const first = balancedRows(rows, 0, '#ebe0d0')
  assert.notEqual(first[0].c, sample.c)
  const second = balancedRows(first, 0, '#dae0e8')
  assert.equal(second[0].c, adjustHex(sample.c, whiteTables('#dae0e8')))
  assert.deepEqual(second.slice(1), rows.slice(1))
  assert.equal(balancedRows(second, 0, null)[0].c, sample.c)
})

test('manual grid includes both selected corners in row order', () => {
  const grid = gridPositions({ x: 42, y: 42 }, { x: 297, y: 202 }, 3, 4, { width: 350, height: 250 })
  assert.equal(grid.length, 12)
  assert.deepEqual(
    grid.map(({ x, y }) => [x, y]),
    [42, 122, 202].flatMap((y) => [42, 127, 212, 297].map((x) => [x, y])),
  )
})
