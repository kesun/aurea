import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

// Flatten the twelve upright pearl faces at the start of the sun's rotation.
// The source and crop geometry stay outside the shipped asset list.
const branding = new URL('../assets/branding/', import.meta.url)
const sun = sharp(fileURLToPath(new URL('source/aurea-rays.webp', branding)))
const face = await sun
  .clone()
  .extract({ left: 1117, top: 734, width: 92, height: 92 })
  .composite([
    {
      input: Buffer.from('<svg width="92" height="92"><circle cx="46" cy="46" r="46"/></svg>'),
      blend: 'dest-in',
    },
  ])
  .png()
  .toBuffer()

const pearls = Array.from({ length: 12 }, (_, index) => {
  const angle = ((index + 0.5) * Math.PI) / 6
  return {
    input: face,
    left: Math.round(640 + 541 * Math.cos(angle) - 46),
    top: Math.round(640 + 541 * Math.sin(angle) - 46),
  }
})
await sun
  .composite(pearls)
  .webp({ lossless: true })
  .toFile(fileURLToPath(new URL('aurea-rays.webp', branding)))
