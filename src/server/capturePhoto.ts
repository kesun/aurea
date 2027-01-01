import { colourGroups } from '../engines/photography.ts'
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { photoMaxEdge } from '../shared/inventory.ts'

// Reuse only plain JPEGs without application markers, comments or trailing data.
function plainJpeg(bytes: Buffer) {
  for (let i = bytes.indexOf(255); i >= 0; i = bytes.indexOf(255, i + 1)) {
    const marker = bytes[i + 1]
    if (marker === 0xd9) return i === bytes.length - 2
    if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) return false
  }
  return false
}
export async function preparePhoto(photo: string, sampleCover = false) {
  const encoded = photo.replace(/\s/g, '')
  if (!/^\/9j\/[a-z0-9+/]*={0,2}$/i.test(encoded)) return
  const bytes = Buffer.from(encoded, 'base64')
  if (bytes.toString('base64') !== encoded) return
  const image = sharp(bytes, { limitInputPixels: 25000000 })
  const { format, width, height, space } = await image.metadata()
  if (format !== 'jpeg') return
  let clean: Buffer
  if (
    space === 'srgb' &&
    Math.max(width, height) <= photoMaxEdge &&
    bytes.length <= 1024 * 1024 &&
    plainJpeg(bytes)
  ) {
    // Metadata alone does not validate the compressed pixel stream.
    await image.raw().toBuffer()
    clean = bytes
  } else {
    clean = await image
      .autoOrient()
      .resize({ width: photoMaxEdge, height: photoMaxEdge, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer()
  }
  return {
    colours: sampleCover ? await coverColours(clean) : undefined,
    digest: createHash('sha256').update(bytes).digest('hex'),
    src: 'data:image/jpeg;base64,' + (clean === bytes ? encoded : clean.toString('base64')),
  }
}

async function coverColours(bytes: Buffer) {
  const { data, info } = await sharp(bytes)
    .resize(250, 250, { fit: 'inside', withoutEnlargement: false })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const groups = colourGroups(data, info.width, info.height)
  return groups.map(({ x, y }) => {
    const start = 4 * (y * info.width + x)
    return '#' + data.toString('hex', start, start + 3)
  })
}
