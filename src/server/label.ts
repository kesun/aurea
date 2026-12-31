import { createRequire } from 'node:module'
import sharp from 'sharp'
import { jpeg } from '../shared/inventory.ts'
import { photo } from './repository.ts'

const { langPath } = createRequire(import.meta.url)('@tesseract.js-data/eng')
let reading = false
export async function readLabel(src: unknown) {
  if (typeof src !== 'string' || reading) return
  const bytes = jpeg.test(src)
    ? Buffer.from(src.slice(23), 'base64')
    : /^\/photo\/[a-f0-9]{64}$/.test(src)
      ? photo(src.slice(7))
      : undefined
  if (!bytes) return
  reading = true
  try {
    const image = await sharp(bytes, { limitInputPixels: 20000000 })
      .rotate()
      .resize({ width: 1800, height: 1800, fit: 'inside' })
      .greyscale()
      .normalise()
      .png()
      .toBuffer()
    const { default: ocr } = await import('tesseract.js')
    const worker = await ocr.createWorker('eng', ocr.OEM.LSTM_ONLY, {
      langPath,
      cacheMethod: 'none',
      errorHandler: () => {},
    })
    try {
      const { data } = await worker.recognize(image)
      return data.text.trim()
    } finally {
      await worker.terminate()
    }
  } finally {
    reading = false
  }
}
