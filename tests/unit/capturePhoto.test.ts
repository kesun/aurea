import { test, expect } from 'vitest'
import sharp from 'sharp'
import { preparePhoto } from '../../src/server/capturePhoto'
import { photoMaxEdge } from '../../src/shared/inventory'
const photo = (width: number) =>
  sharp({ create: { width, height: 100, channels: 3, background: '#cd3265' } }).jpeg({ quality: 75 })
test('plain JPEG keeps original bytes and incomplete scans are rejected', async () => {
  const bytes = await photo(400).toBuffer()
  const encoded = bytes.toString('base64')
  expect((await preparePhoto(encoded))?.src).toBe('data:image/jpeg;base64,' + encoded)
  await expect(preparePhoto(bytes.subarray(0, -50).toString('base64'))).rejects.toThrow()
})
test('orients, resizes and removes metadata before storing photos', async () => {
  const bytes = await photo(2000).withMetadata({ orientation: 6 }).toBuffer()
  const result = await preparePhoto(bytes.toString('base64'))
  const meta = await sharp(Buffer.from(result!.src.split(',')[1], 'base64')).metadata()
  expect(meta.height).toBe(photoMaxEdge)
  expect(meta.width).toBe(70)
  expect(meta.exif).toBeUndefined()
})
test('samples the garment and excludes the surrounding white border', async () => {
  const bytes = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#ffffff' } })
    .composite([{ input: await photo(100).toBuffer() }])
    .jpeg()
    .toBuffer()
  const result = await preparePhoto(bytes.toString('base64'), true)
  expect(result?.colours).toHaveLength(1)
  expect(result?.colours?.[0]).toMatch(/^#c[abcde]3[0-4]6[3-7]$/)
})
