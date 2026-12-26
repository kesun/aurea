import { useEditorDraft } from '../stores/editor.ts'
import type { Product } from './types.ts'
import { freshID } from './identity.ts'
import {
  selectedAesthetics,
  commonKeys,
  wearKeys,
  hasQuantity,
  lengthOptions,
  specificKeys,
} from '../../domain/style.ts'
export function saveStyle(p: Product, previous?: Product) {
  p.uid = previous?.uid || freshID()
  const { aestheticLevels, occasions, attributes, wearState, quantity, kind, format } =
    useEditorDraft.getState()
  if (occasions.length) p.occasions = occasions
  const tags = selectedAesthetics(aestheticLevels)
  if (tags.length) p.aesthetics = tags
  const partial = tags.filter((tag) => aestheticLevels[tag] < 1)
  if (partial.length)
    p.aestheticWeights = Object.fromEntries(partial.map((tag) => [tag, aestheticLevels[tag]]))
  const keys = [...commonKeys]
  if (p.collection === 'fashion') {
    keys.push(...wearKeys, ...specificKeys(kind, format))
    if (wearState !== 'Available') p.wearState = wearState
    if (hasQuantity(kind) && quantity) p.quantity = Number(quantity)
  }
  const selected = keys.filter(
    (k) => attributes[k] && (k !== 'Length' || lengthOptions(kind, format).includes(attributes[k])),
  )
  if (selected.length) p.attributes = Object.fromEntries(selected.map((k) => [k, attributes[k]]))
}
