import { useEditorDraft } from '../stores/editor.ts'
import { filterKey } from './collectionSelectors.ts'
import { alphabetical, $ } from './controls.ts'
import { fashionTypes } from '../../domain/style.ts'
import type { Product, Group } from './types.ts'
import { useWardrobeDraft, useSetView } from '../stores/wardrobe.ts'
import { session } from './session.ts'
import { edit } from './editor.ts'

export const fashionKinds = alphabetical(Object.keys(fashionTypes))

export function setsFor(list: Product[]) {
  const sets = new Map<string, Group>()
  for (const p of list)
    if (isFashion(p) && p.setId) {
      if (!sets.has(p.setId)) sets.set(p.setId, { id: p.setId, name: p.setName ?? '', pieces: [] })
      sets.get(p.setId)!.pieces.push(p)
    }
  return sets
}

export function showSet(p: Product) {
  if (p.setId) useSetView.setState({ id: p.setId })
}

export function startPiece(p: Product) {
  edit()
  useEditorDraft.setState({ brand: p.brand || '' })
  useWardrobeDraft.setState({ id: p.setId!, name: p.setName ?? '' })
  $('setDetails').open = true
}

export function assignSet(p: Product) {
  const { id, name: raw } = useWardrobeDraft.getState()
  if (!id) return true
  const name = raw.trim()
  if (
    !name ||
    [...setsFor(session.items).values()].some(
      (set) => set.id !== id && filterKey(set.name) === filterKey(name),
    )
  ) {
    $('setDetails').open = true
    $('setName').focus()
    alert(name ? 'Choose the existing set or enter a different name.' : 'Enter a name for the set.')
    return false
  }
  p.setId =
    id === 'new'
      ? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join(
          '',
        )
      : id
  p.setName = name
  return true
}

export const isFashion = (p: Product) => Object.hasOwn(fashionTypes, p.kind)

export function configureCollection() {
  $('seriesField').hidden = $('detailField').hidden = session.fashion
  $('wardrobeOptions').hidden = !session.fashion
  $('itemNameLabel').textContent = session.fashion ? 'Item name (optional)' : 'Product name (optional)'
  $('colourLabel').placeholder = session.fashion ? 'e.g. Dusty rose' : 'e.g. 012 Rosewood'
  $('add').title = session.fashion ? 'Add fashion item' : 'Add product'
  $('add').setAttribute('aria-label', $('add').title)
}

export function wardrobeShape(kind: string) {
  const shapes = {
    Clothing:
      'M27 14L12 23 4 42 18 49 23 38 21 77H69L67 38 72 49 86 42 78 23 63 14Q45 42 27 14ZM27 14Q45 23 63 14',
    Shoes: 'M12 27Q25 34 37 45T59 56L77 54Q86 55 86 65Q51 78 38 62L21 44 18 70H13Q15 49 7 40Z',
    Bags: 'M16 32H74L82 74H8ZM31 36V22A14 14 0 0 1 59 22V36M15 39Q45 62 75 39M41 48H49V57H41Z',
    Jewellery: 'M8 15Q45 89 82 15M45 52L55 66 45 79 35 66ZM35 66H55',
    Accessories:
      'M10 28L19 39M80 28L71 39M37 44Q45 39 53 44M6 38Q20 31 37 39Q38 65 18 59Q6 57 6 38ZM84 38Q70 31 53 39Q52 65 72 59Q84 57 84 38Z',
  }
  return (
    shapes[kind as keyof typeof shapes] ||
    shapes[
      ['Tops', 'Bottoms', 'Outerwear', 'Dresses & one-pieces'].includes(kind) ? 'Clothing' : 'Accessories'
    ]
  )
}
