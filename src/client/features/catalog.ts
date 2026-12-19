import { session } from './session.ts'
import { useGallery } from '../stores/selection.ts'

export const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function gridPhoto(src: string) {
  const size = session.selecting || useGallery.getState().views[session.fashion ? 2 : 0] ? 400 : 600
  return src.replace(/^\/photo\/([a-f0-9]{64})$/, '/thumb/' + size + '/$1')
}
