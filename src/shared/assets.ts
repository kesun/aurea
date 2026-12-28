import { portraitSheet } from './portraits.ts'
import { hairCatalogue } from '../domain/hairstyles.ts'

// Source paths are relative to assets/. The app serves each file by its basename.
export const staticAssets: Record<string, string> = {
  'branding/app.webmanifest': 'application/manifest+json',
  'branding/eggplant.webp': 'image/webp',
  'branding/aurea-rays.webp': 'image/webp',
  'branding/aurea.png': 'image/png',
  'illustrations/lash-natural.webp': 'image/webp',
  'illustrations/lash-wispy.webp': 'image/webp',
  'illustrations/lash-doll-eye.webp': 'image/webp',
  'illustrations/lash-foxy.webp': 'image/webp',
  'illustrations/lash-spiky.webp': 'image/webp',
  'illustrations/lash-dramatic.webp': 'image/webp',
  'fonts/ImperialScript-Regular.ttf': 'font/ttf',
  'decorations/royal-damask.svg': 'image/svg+xml',
}
for (const sheet of new Set(hairCatalogue.map((h) => portraitSheet(h.id))))
  staticAssets['illustrations/' + sheet] = 'image/webp'
