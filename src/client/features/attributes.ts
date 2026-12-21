import { useEditorDraft } from '../stores/editor.ts'
import type { Product } from './types.ts'
import { freshID } from './identity.ts'
import { commonKeys, wearKeys, hasQuantity, specificKeys } from '../../domain/style.ts'
export function saveStyle(p: Product, previous?: Product) {
  p.uid = previous?.uid || freshID()
  const { tags, occasions, attributes, wearState, quantity, kind, format } = useEditorDraft.getState()
  if (occasions.length) p.occasions = occasions
  if (tags.length) p.aesthetics = tags
  const keys = [...commonKeys]
  if (p.collection === 'fashion') {
    keys.push(...wearKeys, ...specificKeys(kind, format))
    if (wearState !== 'Available') p.wearState = wearState
    if (hasQuantity(kind) && quantity) p.quantity = Number(quantity)
  }
  const selected = keys.filter((k) => attributes[k])
  if (selected.length) p.attributes = Object.fromEntries(selected.map((k) => [k, attributes[k]]))
}
