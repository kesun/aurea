import { alphabetical, $, byName, categoryOptions, opts, finishes } from './controls.ts'
import { fashionTypes } from '../../domain/style.ts'
import type { Product, Group } from './types.ts'
import { esc, gridPhoto, filterKey } from './catalog.ts'
import { productTitle } from '../../domain/products.ts'
import { session } from './session.ts'
import { edit } from './editor.ts'

const fashionKinds = alphabetical(Object.keys(fashionTypes))

export const seasons = ['All year', 'Spring', 'Summer', 'Autumn', 'Winter']

const quarters = seasons.slice(1)

export function wornIn(p: Product) {
  if (Array.isArray(p.seasons)) return p.seasons
  return p.detail === 'All year' ? quarters : quarters.filter((v) => v === p.detail)
}

export function seasonLabel(p: Product) {
  const values = wornIn(p)
  return values.length === 4 ? 'All year' : values.join(', ')
}

function validWardrobe(p: Product) {
  return (
    (p.seasons === undefined ||
      (Array.isArray(p.seasons) &&
        new Set(p.seasons).size === p.seasons.length &&
        p.seasons.every((v) => quarters.includes(v)))) &&
    ((p.setId === undefined && p.setName === undefined) ||
      (typeof p.setId === 'string' &&
        /^[a-f0-9]{32}$/.test(p.setId) &&
        typeof p.setName === 'string' &&
        p.setName.trim() &&
        p.setName.length <= 80))
  )
}

export const selectedSeasons = () => quarters.filter((v, i) => $('wear' + (i + 1)).checked)

export function setSeasons(values: string[]) {
  quarters.forEach((v, i) => ($('wear' + (i + 1)).checked = values.includes(v)))
  $('wear0').checked = values.length === 4
}

export function setsFor(list: Product[]) {
  const sets = new Map()
  for (const p of list)
    if (isFashion(p) && p.setId) {
      if (!sets.has(p.setId)) sets.set(p.setId, { id: p.setId, name: p.setName, pieces: [] })
      sets.get(p.setId).pieces.push(p)
    }
  return sets
}

export function setOptions(select: HTMLSelectElement, sets: Map<string, Group>, filter = false) {
  const previous = select.value
  const options = filter
    ? [
        ['', 'All items'],
        ['solo', 'Standalone items'],
        ['sets', 'Items in sets'],
      ]
    : [
        ['', 'Standalone item'],
        ['new', '＋ Create a set'],
      ]
  for (const { id, name } of [...sets.values()].sort((a, b) => byName(a.name, b.name)))
    options.push([id, name])
  select.innerHTML = options
    .map(([id, label]) => '<option value="' + id + '">' + esc(label) + '</option>')
    .join('')
  select.value = options.some(([id]) => id === previous) ? previous : ''
  return select.value
}

function piecesMarkup(pieces: Product[], interactive: boolean) {
  return pieces
    .map((p, i) => {
      const photo = p.cover
        ? '<img loading=lazy alt="" src="' + gridPhoto(p.cover) + '">'
        : wardrobeCard(p.kind)
      const body =
        '<span class=piecePhoto>' +
        photo +
        '</span>' +
        esc([productTitle(p), p.colourLabel].filter(Boolean).join(' · '))
      return interactive
        ? '<button type=button data-piece="' + i + '">' + body + '</button>'
        : '<figure>' + body + '</figure>'
    })
    .join('')
}

export function showSet(p: Product) {
  const set = session.wardrobeSets.get(p.setId || '')
  if (!set) return
  $('setTitle').textContent = set.name
  $('setPieces').innerHTML = piecesMarkup(set.pieces, true)
  $('setPieces').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-piece]')
    if (b) {
      $('setView').close()
      edit(set.pieces[Number(b.dataset.piece)])
    }
  }
  $('joinSet').hidden = session.hubbyMode
  $('joinSet').onclick = () => {
    $('setView').close()
    startPiece(p)
  }
  $('setView').showModal()
  $('setView').scrollTop = 0
}

export function updateSetChoice() {
  const id = $('setChoice').value,
    set = session.wardrobeSets.get(id)
  $('setNameField').hidden = $('addPiece').hidden = !id
  $('setName').value = set?.name || ''
  $('setNameLabel').textContent = set ? 'Set name (renames all pieces)' : 'Set name'
  $('setCaption').textContent = id ? ' · ' + (set?.name || 'New set') : ''
  $('relatedPieces').innerHTML = piecesMarkup(
    (set?.pieces || []).filter((p) => p !== session.items[session.current]),
    false,
  )
}

export function startPiece(p: Product) {
  edit()
  $('brand').value = p.brand || ''
  $('setChoice').value = p.setId!
  updateSetChoice()
  $('setDetails').open = true
}

export function assignSet(p: Product) {
  const id = $('setChoice').value
  if (!id) return true
  const name = $('setName').value.trim()
  if (
    !name ||
    [...session.wardrobeSets.values()].some((set) => set.id !== id && filterKey(set.name) === filterKey(name))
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
  $('seriesField').hidden = $('seriesFilter').hidden = $('detailField').hidden = session.fashion
  $('setFilter').hidden = $('wardrobeOptions').hidden = !session.fashion
  $('itemNameLabel').textContent = session.fashion ? 'Item name (optional)' : 'Product name (optional)'
  $('colourLabel').placeholder = session.fashion ? 'e.g. Dusty rose' : 'e.g. 012 Rosewood'
  const choices = session.fashion ? fashionKinds : categoryOptions
  $('category').innerHTML = opts([session.fashion ? 'All categories' : 'All products', ...choices])
  $('kind').innerHTML = opts(choices)
  $('query').placeholder = session.fashion ? 'Search wardrobe…' : 'Search products…'
  $('add').title = session.fashion ? 'Add fashion item' : 'Add product'
  $('add').setAttribute('aria-label', $('add').title)
}

export function wardrobeCard(kind: string) {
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
    '<svg aria-hidden="true" width="55%" height="55%" viewBox="0 0 90 90" fill="#fff8ef99" stroke="#aa7159" stroke-width="2.2" stroke-linejoin="round"><path d="' +
    (shapes[kind as keyof typeof shapes] ||
      shapes[
        ['Tops', 'Bottoms', 'Outerwear', 'Dresses & one-pieces'].includes(kind) ? 'Clothing' : 'Accessories'
      ]) +
    '"/></svg>'
  )
}
export function bindWardrobe() {
  $('seasonChoices').innerHTML = seasons
    .map((name, i) => '<label><input type=checkbox id=wear' + i + '>' + name + '</label>')
    .join('')

  $('wear0').onchange = () => setSeasons($('wear0').checked ? quarters : [])

  quarters.forEach((v, i) => ($('wear' + (i + 1)).onchange = () => setSeasons(selectedSeasons())))

  $('addPiece').onclick = () => $('product').requestSubmit($('saveNext'))

  $('setChoice').onchange = updateSetChoice

  finishes.sort(byName)
}
