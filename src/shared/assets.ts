import { portraitSheet } from './portraits.ts'
import { hairCatalogue } from '../domain/hairstyles.ts'

// Source paths are relative to assets/. The app serves each file by its basename.
export const staticAssets: Record<string, string> = {
  'branding/app.webmanifest': 'application/manifest+json',
  'branding/eggplant.webp': 'image/webp',
  'branding/aurea-rays.webp': 'image/webp',
  'branding/aurea.png': 'image/png',
  'fonts/ImperialScript-Regular.ttf': 'font/ttf',
  'decorations/royal-damask.svg': 'image/svg+xml',
}
for (const sheet of new Set(hairCatalogue.map((h) => portraitSheet(h.id))))
  staticAssets['illustrations/' + sheet] = 'image/webp'
