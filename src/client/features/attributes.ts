import { $, alphabetical, opts } from './controls.ts'
import { attributeOptions, styleTags } from '../../domain/style.ts'
import type { Product } from './types.ts'
import { session } from './session.ts'
import { freshID } from './identity.ts'
import { render } from './collection.ts'

export function choicesHTML(values: string[], selected: string[] = []) {
  return values
    .map(
      (v) =>
        '<label><input type=checkbox value="' +
        v +
        '"' +
        (selected.includes(v) ? ' checked' : '') +
        '>' +
        v +
        '</label>',
    )
    .join('')
}

export function checkedValues(id: string) {
  return Array.from($(id).querySelectorAll?.<HTMLInputElement>('input:checked') || [], (el) => el.value)
}

function attributeFields(keys: string[], values: Record<string, string> = {}) {
  return keys
    .map(
      (k) =>
        '<label>' +
        k +
        '<select data-attribute="' +
        k +
        '"><option value="">Not specified</option>' +
        alphabetical(attributeOptions[k as keyof typeof attributeOptions].split('|'))
          .map(
            (v) =>
              '<option' +
              (values[k as keyof typeof attributeOptions] === v ? ' selected' : '') +
              '>' +
              v +
              '</option>',
          )
          .join('') +
        '</select></label>',
    )
    .join('')
}

function readAttributes(id: string) {
  const a: Record<string, string> = {}
  for (const el of $(id).querySelectorAll?.<HTMLSelectElement>('[data-attribute]') || [])
    if (el.value) a[el.dataset.attribute!] = el.value
  return a
}

function specificKeys(kind: string, type: string) {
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

export function updateCut(p?: Product) {
  const kind = $('kind').value,
    type = $('format').value
  const quantity = kind === 'Hair accessories' || type === 'Hair accessory'
  const prior = p?.quantity || $('hairQuantity')?.value || 1
  $('cutFields').innerHTML =
    attributeFields(specificKeys(kind, type), p?.attributes || readAttributes('cutFields')) +
    (quantity
      ? '<label>Pieces owned<input id=hairQuantity type=number min=1 max=999 value="' +
        Number(prior) +
        '"></label>'
      : '')
}

export function addColour(value = '#c39282') {
  const box = $('colourPicks')
  const part = document.createElement('span')
  part.innerHTML =
    '<input type=color aria-label="Wardrobe colour" value="' +
    value +
    '"><button type=button aria-label="Remove colour">×</button>'
  part.querySelector('button')!.onclick = () => {
    part.remove()
    $('newColour').hidden = false
  }
  box.insertBefore(part, $('newColour'))
  $('newColour').hidden = box.children.length > 5
}

function tagSummary() {
  const count = checkedValues('styleTags').length
  $('tagCount').textContent = count ? count + ' aesthetic' + (count === 1 ? '' : 's') : 'Optional'
}

export function loadStyle(p?: Product) {
  $('styleEditor').open = $('tagPicker').open = false
  $('styleTags').innerHTML = choicesHTML(styleTags, p?.aesthetics)
  tagSummary()
  $('styleCommon').innerHTML = attributeFields(['Formality', 'Visual prominence'], p?.attributes)
  $('garmentDetails').hidden = !session.fashion
  if (!session.fashion) return
  $('wearFields').innerHTML =
    '<label>Availability<select id=wearState>' +
    opts(['Available', 'In laundry', 'Set aside']) +
    '</select></label>' +
    attributeFields(['Pattern', 'Temperature', 'Intensity', 'Comfort', 'Warmth'], p?.attributes)
  $('wearState').value = p?.wearState || 'Available'
  $('colourPicks').innerHTML = '<button type=button id=newColour>+ Add colour</button>'
  $('newColour').onclick = () => addColour()
  for (const c of p?.colours || []) addColour(c)
  $('cutFields').innerHTML = ''
  updateCut(p)
}

export function saveStyle(p: Product, previous?: Product) {
  p.uid = previous?.uid || freshID()
  const tags = checkedValues('styleTags')
  if (tags.length) p.aesthetics = tags
  const a = readAttributes('styleCommon')
  if (session.fashion) {
    Object.assign(a, readAttributes('wearFields'), readAttributes('cutFields'))
    const colours = Array.from($('colourPicks').querySelectorAll?.('input') || [], (el) => el.value)
    if (colours.length) p.colours = colours
    if ($('wearState').value !== 'Available') p.wearState = $('wearState').value
    if ($('hairQuantity')?.value) p.quantity = Number($('hairQuantity').value)
  }
  if (Object.keys(a).length) p.attributes = a
}
export function bindAttributes() {
  $('styleTags').onchange = tagSummary

  $('aestheticFilter').innerHTML = $('hairStyle').innerHTML =
    '<option value="">All aesthetics</option>' + opts(styleTags)

  $('aestheticFilter').onchange = $('wearFilter').onchange = () => render()
}
