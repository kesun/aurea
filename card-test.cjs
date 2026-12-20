const sharp = require('sharp')
const assert = require('node:assert/strict')
const { locateLumina: detect } = require('./src/engines/photography.ts')

// Known marker geometry lets CI exercise orientation and masking without personal photos.
function fixture() {
  const raw = Buffer.alloc(1400 * 1050 * 4, 255)
  function square(cx, cy, width, colour) {
    for (let y = cy - width / 2; y < cy + width / 2; y++)
      for (let x = cx - width / 2; x < cx + width / 2; x++) raw.set(colour, (y * 1400 + x) * 4)
  }
  for (const [x, y] of [
    [1110, 292],
    [1210, 292],
    [1110, 392],
  ]) {
    for (const [size, value] of [
      [42, 0],
      [30, 255],
      [18, 0],
    ])
      square(x, y, size, [value, value, value])
  }
  const red = [210, 40, 40],
    green = [40, 210, 40],
    blue = [40, 40, 210]
  for (const [x, y, c] of [
    [941, 380, red],
    [1029, 380, blue],
    [941, 468, blue],
    [1030, 468, green],
    [1120, 468, red],
    [1120, 557, red],
    [1210, 557, red],
  ])
    square(x, y, 48, c)
  square(985, 700, 100, [159, 168, 176])
  return raw
}
function test(width, height, bytes) {
  const result = detect({
    canvas: { width, height },
    getImageData(x, y, w, h) {
      const data = Buffer.alloc(w * h * 4)
      for (let j = 0; j < h; j++)
        bytes.copy(data, j * w * 4, 4 * ((y + j) * width + x), 4 * ((y + j) * width + x + w))
      return { data }
    },
  })
  console.log(result)
  return result
}
async function run(file) {
  const raw = file
    ? await sharp(file)
        .resize(1400, 1050, { fit: 'fill' })
        .toColourspace('srgb')
        .ensureAlpha()
        .raw()
        .toBuffer()
    : fixture()
  const match = test(1400, 1050, raw)
  assert(match && match.x > 940 && match.x < 1030 && match.y > 655 && match.y < 745)
  const rotated = Buffer.alloc(raw.length)
  for (let y = 0; y < 1050; y++)
    for (let x = 0; x < 1400; x++)
      rotated.writeUInt32LE(raw.readUInt32LE(4 * (1400 * y + x)), 4 * (1050 * x + 1049 - y))
  assert(test(1050, 1400, rotated))
  for (let y = 0; y < 1050; y++) raw.fill(0, 4 * (1400 * y + 900), 4 * (1400 * y + 1400))
  assert.equal(test(1400, 1050, raw), null)
}
module.exports = { fixture }
if (require.main === module) run(process.argv[2]).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
