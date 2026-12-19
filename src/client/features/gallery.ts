import { $ } from './controls.ts'
import { session } from './session.ts'
import { galleryViews, galleryKeys } from './grid.ts'
import { useResults } from '../stores/results.ts'

export function syncGallery() {
  const toggle = $('galleryToggle'),
    compact = session.selecting || galleryViews[session.fashion ? 2 : Number(session.mode)]
  toggle.setAttribute('aria-label', session.mode ? 'Compact shade grid' : 'Photo grid')
  toggle.setAttribute('aria-pressed', String(compact))
  toggle.title = session.mode
    ? compact
      ? 'Show shade details'
      : 'Show swatches only'
    : compact
      ? 'Show product details'
      : 'Show photos only'
  $('grid').className = session.mode ? (compact ? 'shades compact' : 'shades') : compact ? 'gallery' : ''
}
export function bindGallery() {
  $('galleryToggle').onclick = () => {
    const i = session.fashion ? 2 : Number(session.mode)
    galleryViews[i] = !galleryViews[i]
    syncGallery()
    useResults.setState({ compact: galleryViews[i] })
    try {
      localStorage.setItem(galleryKeys[i], String(galleryViews[i]))
    } catch {}
  }
}
