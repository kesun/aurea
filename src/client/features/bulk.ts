import type { Product } from './types.ts'
import { session } from './session.ts'
import { $ } from './controls.ts'
import { placeOrder, suggestions } from './suggestions.ts'
import { render } from './collection.ts'
import { writeShared } from './sync.ts'
import { attrText } from './playground.ts'

export const selectedItems = new Set<Product>()

export function endSelection() {
  session.selecting = false
  session.batchRows = []
  session.batchLibrary = null
  selectedItems.clear()
  if ($('batchDialog').open) $('batchDialog').close()
  $('batchBar').hidden = true
}

export function paintSelection() {
  const visible = session.batchRows.filter((row) => selectedItems.has(row.p)).length
  const count = selectedItems.size,
    hidden = count - visible
  $('batchCount').textContent = count + ' selected' + (hidden ? ' · ' + hidden + ' outside filters' : '')
  $('batchDelete').disabled = $('batchEdit').disabled = $('batchClear').disabled = !count
  $('batchAll').disabled = visible === session.batchRows.length
  $('batchAll').textContent = 'Select all (' + session.batchRows.length + ')'
  for (const card of $('grid').querySelectorAll<HTMLElement>('.card[data-row]')) {
    card.setAttribute(
      'aria-pressed',
      String(selectedItems.has(session.batchRows[Number(card.dataset.row)].p)),
    )
  }
}

function batchFields(products: Product[]) {
  const fields = [['place', 'Where it’s stored']]
  if (session.fashion) fields.push(['size', 'Size'], ['material', 'Material'])
  else fields.push(['setAside', 'Availability'])
  return fields
}

function batchPatch() {
  const patch: Record<string, string | boolean> = {}
  for (const field of $('batchFields').querySelectorAll<HTMLInputElement>('[data-field]')) {
    const key = field.dataset.field!,
      value = field.value.trim()
    if (key === 'setAside') {
      if (value) patch[key] = value === 'pause'
    } else if ($('erase-' + key).checked) patch[key] = ''
    else if (value) patch[key] = value
  }
  return patch
}

function batchUpdate(
  source: Product[],
  selected: Set<Product>,
  patch: { setAside?: boolean; place?: string; size?: string; material?: string },
) {
  const order = source.reduce((max, p) => Math.max(max, placeOrder(p)), 0) + 1
  return source.map((p) => {
    if (!selected.has(p)) return p
    const next = { ...p, ...patch }
    if ('place' in patch && patch.place !== p.place) next.placeOrder = order
    if (next.setAside === false) delete next.setAside
    return next
  })
}

function previewBatch() {
  const patch = batchPatch()
  const changed = [...selectedItems].filter((p) =>
    Object.keys(patch).some((k) => patch[k] !== (k === 'setAside' ? !!p[k] : p[k] || '')),
  ).length
  $('batchChanges').textContent = changed ? changed + ' will change' : 'No changes'
  $('batchApply').disabled = !changed
}
export function bindBulk() {
  $('selectItems').onclick = () => {
    if (session.hubbyMode || session.mode || session.playing || session.busy) return
    session.selecting = true
    session.batchLibrary = session.items
    render()
    $('batchAll').focus({ preventScroll: true })
  }

  $('batchCancel').onclick = () => {
    endSelection()
    render()
  }

  $('batchAll').onclick = () => {
    for (const row of session.batchRows) selectedItems.add(row.p)
    paintSelection()
  }

  $('batchClear').onclick = () => {
    selectedItems.clear()
    paintSelection()
  }

  $('batchClose').onclick = () => $('batchDialog').close()

  $('batchDelete').onclick = () => {
    if (
      !session.selecting ||
      !selectedItems.size ||
      session.hubbyMode ||
      session.busy ||
      session.items !== session.batchLibrary
    )
      return
    const count = selectedItems.size
    const hidden = count - session.batchRows.filter((row) => selectedItems.has(row.p)).length
    const label = (session.fashion ? 'fashion item' : 'product') + (count === 1 ? '' : 's')
    const warning = hidden ? '\n\n' + hidden + ' selected outside the current filters.' : ''
    if (
      !confirm(
        'Delete ' +
          count +
          ' selected ' +
          label +
          ' from your collection?' +
          warning +
          '\n\nThis cannot be undone.',
      )
    )
      return
    writeShared(
      session.items.filter((p) => !selectedItems.has(p)),
      null,
      true,
    )
  }

  $('batchEdit').onclick = () => {
    if (!session.selecting || !selectedItems.size || session.hubbyMode) return
    $('batchHint').textContent =
      $('batchCount').textContent + '. Blank fields stay unchanged. Choose Clear to remove a value.'
    $('batchFields').innerHTML = batchFields([...selectedItems])
      .map(([key, label]) => {
        if (key === 'setAside')
          return '<label>Availability<select data-field=setAside><option value="">Keep current</option><option value=use>Available for Playground</option><option value=pause>Set aside</option></select></label>'
        const options = suggestions(key)
          .map((v) => '<option value="' + attrText(v) + '"></option>')
          .join('')
        return (
          '<div class=batchLine><label>' +
          label +
          '<input data-field="' +
          key +
          '" list="values-' +
          key +
          '" placeholder="Keep current" autocomplete=off></label><datalist id="values-' +
          key +
          '">' +
          options +
          '</datalist><label><input type=checkbox id="erase-' +
          key +
          '"> Clear</label></div>'
        )
      })
      .join('')
    previewBatch()
    $('batchDialog').showModal()
  }

  $('batchFields').oninput = (e) => {
    const field = e.target as HTMLInputElement
    if (field.type === 'checkbox')
      (e.target as HTMLElement)
        .closest<HTMLElement>('.batchLine')!
        .querySelector<HTMLInputElement>('[data-field]')!.disabled = field.checked
    previewBatch()
  }

  $('batchForm').onsubmit = (e) => {
    e.preventDefault()
    if (
      !session.selecting ||
      session.busy ||
      session.hubbyMode ||
      session.items !== session.batchLibrary ||
      $('batchApply').disabled
    )
      return
    const next = batchUpdate(session.items, selectedItems, batchPatch())
    writeShared(next, null, true)
  }
}
