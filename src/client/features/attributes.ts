import { useEditorDraft } from '../stores/editor.ts'
import type { Product } from './types.ts'
import { freshID } from './identity.ts'
export const commonKeys = ['Formality', 'Visual prominence']
export const wearKeys = ['Pattern', 'Temperature', 'Intensity', 'Comfort', 'Warmth']
export function hasQuantity(kind: string, format: string) {
  return kind === 'Hair accessories' || format === 'Hair accessory'
}
export function specificKeys(kind: string, type: string) {
  if (kind === 'Clothing')
    kind = ['Blouse', 'Shirt', 'Top', 'T-shirt', 'Knitwear'].includes(type)
      ? 'Tops'
      : ['Jeans', 'Skirt', 'Trousers', 'Shorts'].includes(type)
        ? 'Bottoms'
        : ['Jacket', 'Coat'].includes(type)
          ? 'Outerwear'
          : 'Dresses & one-pieces'
  if (kind === 'Jewellery')
    return [
      'Hardware',
      ...(['Earrings', 'Necklace', 'Pendant'].includes(type) ? ['Jewellery length'] : []),
      ...(type === 'Earrings' ? ['Attachment'] : ['Layer friendly']),
    ]
  return (
    {
      Tops: ['Neckline', 'Sleeves', 'Fit', 'Length'],
      Bottoms: ['Rise', 'Silhouette', 'Length'],
      'Dresses & one-pieces': ['Neckline', 'Sleeves', 'Silhouette', 'Length', 'Volume'],
      Outerwear: ['Length', 'Fit', 'Layering', 'Hardware'],
      Shoes: ['Heel height', 'Toe', 'Hardware'],
      Bags: ['Capacity', 'Carry', 'Hardware'],
      'Hair accessories': ['Attachment', 'Hold', 'Decoration', 'Hardware'],
      Headwear: ['Brim', 'Decoration'],
      Hosiery: ['Sock height', 'Coverage'],
      Belts: ['Width', 'Hardware'],
      Scarves: ['Width', 'Hair friendly'],
      Eyewear: ['Frame', 'Frame weight', 'Hardware'],
      Accessories:
        type === 'Hair accessory' ? ['Attachment', 'Hold', 'Decoration'] : ['Hardware', 'Decoration'],
    }[kind] || []
  )
}

export function addColour(value = '#c39282') {
  useEditorDraft.setState(({ colours }) => ({ colours: colours.length < 5 ? [...colours, value] : colours }))
}
export function saveStyle(p: Product, previous?: Product) {
  p.uid = previous?.uid || freshID()
  const { tags, attributes, colours, wearState, quantity, kind, format } = useEditorDraft.getState()
  if (tags.length) p.aesthetics = tags
  const keys = [...commonKeys]
  if (p.collection === 'fashion') {
    keys.push(...wearKeys, ...specificKeys(kind, format))
    if (colours.length) p.colours = colours
    if (wearState !== 'Available') p.wearState = wearState
    if (hasQuantity(kind, format) && quantity) p.quantity = Number(quantity)
  }
  const selected = keys.filter((k) => attributes[k])
  if (selected.length) p.attributes = Object.fromEntries(selected.map((k) => [k, attributes[k]]))
}
