import { currentScent, drawScent, drawPrepList } from './preparation.ts'
import { drawGuide, placeTag } from './instructions.ts'
import { $ } from './controls.ts'
import { session } from './session.ts'
import type { LookPick } from './types.ts'
import { attrText, playKinds } from './playground.ts'
import { lookAreas, amount, saveLook } from './coverage.ts'
import { drawChoices } from './choices.ts'
import { finishIcon } from './controls.ts'
import { lookSwatch, openShadePhoto } from './lookPhotos.ts'
import { esc } from './catalog.ts'
import { navigate } from './navigation.ts'

export function drawLook() {
  const scent = currentScent()
  drawScent(scent)
  const ordered = drawGuide()
  drawPrepList(scent, ordered)
  $('lookCount').textContent = session.look.length ? 'My look · ' + session.look.length : 'My look'
  $('undoLook').disabled = !session.previousLook
  $('clearLook').disabled = !session.look.length
  const removeLabel = (x: LookPick) => attrText('Remove ' + x.name + ' ' + x.detail)
  let strip = '',
    canResize = false
  const adjustable = new Set()
  for (const [area, categories] of Object.entries(lookAreas)) {
    const row = categories.flatMap((k) => session.look.flatMap((x, i) => (x.kind === k && x.c ? [i] : [])))
    if (!row.length) continue
    if (row.length > 1) {
      canResize = true
      for (const i of row) adjustable.add(i)
    }
    let groups = ''
    for (const kind of categories) {
      const ids = row.filter((i) => session.look[i].kind === kind)
      if (!ids.length) continue
      const label =
        categories.length > 1
          ? '<b title="' + kind + '">' + (kind === 'Highlighter/Illuminator' ? 'Highlighter' : kind) + '</b>'
          : ''
      const sum = ids.reduce((n, i) => n + amount(session.look[i]), 0)
      const picks = ids.map((i) => {
        const x = session.look[i],
          next = row[row.indexOf(i) + 1]
        const grip =
          next === undefined
            ? ''
            : '<span class="lookGrip" aria-hidden="true" data-left="' +
              i +
              '" data-right="' +
              next +
              '" title="Drag to resize"></span>'
        return (
          '<button data-drop="' +
          i +
          '" style="--paint:' +
          x.c +
          ';flex-grow:' +
          amount(x) +
          '" title="' +
          removeLabel(x) +
          '" aria-label="' +
          removeLabel(x) +
          '">' +
          finishIcon(x.finish) +
          '</button>' +
          grip
        )
      })
      groups +=
        '<div class=lookGroup role=group aria-label="' +
        kind +
        '" style="flex:' +
        sum +
        ';min-width:' +
        Math.max(ids.length * 26, 56) +
        'px">' +
        label +
        '<div class=lookColours>' +
        picks.join('') +
        '</div></div>'
    }
    strip += '<div class=lookRow><span>' + area + '</span><div class=lookTrack>' + groups + '</div></div>'
  }
  $('evenLook').hidden = !canResize
  $('evenLook').disabled = !session.look.some((x) => amount(x) !== 30)
  const slider = (x: LookPick, i: number) =>
    adjustable.has(i)
      ? '<input type="range" min="1" max="100" step="any" value="' +
        amount(x) +
        '" data-weight="' +
        i +
        '" aria-label="Relative amount of ' +
        attrText(x.name + ' ' + x.detail) +
        '">'
      : ''

  $('lookStrip').innerHTML =
    strip ||
    (session.look.length
      ? '<p>Colourless products are listed in My picks.</p>'
      : '<p>Pick shades below to see them side by side.</p>')
  let html = ''
  const collapsed = new Set(
    Array.from(
      $('lookList').querySelectorAll?.<HTMLDetailsElement>('details:not([open])') || [],
      (d) => d.dataset.category,
    ),
  )
  for (const k of playKinds) {
    const rows = session.look
      .map((x, i) =>
        x.kind !== k
          ? ''
          : '<div class=lookPick>' +
            lookSwatch(x, i) +
            '<span>' +
            placeTag(x.place) +
            esc(x.name) +
            '<small>' +
            esc(x.detail || '') +
            '</small>' +
            slider(x, i) +
            '</span><button data-drop="' +
            i +
            '" aria-label="' +
            removeLabel(x) +
            '">×</button></div>',
      )
      .join('')
    if (rows) {
      html +=
        '<details data-category="' +
        esc(k) +
        '"' +
        (collapsed.has(k) ? '' : ' open') +
        '><summary>' +
        esc(k) +
        '</summary>' +
        rows
      if (k === 'Mascara' && !session.look.some((x) => x.role === 'lashes'))
        html += '<small>Add a main mascara between primer and top coat.</small>'
      html += '</details>'
    }
  }
  $('lookList').innerHTML = html || '<p>Your products and shade details will appear here.</p>'
}

function addLash(items: LookPick[], x: LookPick) {
  // Replace the same step and display the routine in application order.
  const rest = items.filter((y) => y.kind !== 'Mascara')
  const lashes = items.filter(
    (y) => y.kind === 'Mascara' && y.role !== x.role && y.productKey !== x.productKey,
  )
  const order = ['lashBase', 'lashes', 'lashTop']
  const style = items.find((y) => y.style)?.style
  lashes.push({ ...x, style, weight: x.role === 'lashes' ? 4 : 1 })
  return rest.concat(lashes.sort((a, b) => order.indexOf(a.role!) - order.indexOf(b.role!)))
}

export function changeLook(next: LookPick[], undo = false) {
  session.previousLook = undo ? null : session.look
  session.look = next
  saveLook()
  drawLook()
  const chosen = new Set(session.look.map((x) => x.key))
  for (const b of document.querySelectorAll<HTMLElement>('#lookChoices [data-pick]'))
    b.setAttribute('aria-pressed', String(chosen.has(session.pickOptions[Number(b.dataset.pick)].key)))
}
export function bindLook() {
  $('studio').onclick = (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('button')
    if (!button) return
    if (button.dataset.photo !== undefined) {
      const item = session.look[Number(button.dataset.photo)]
      return openShadePhoto(
        button.dataset.extra ? item[button.dataset.extra as 'clearBrow' | 'clearFinish']! : item,
      )
    }
    const { kind, pick, drop } = button.dataset
    if (kind !== undefined) {
      session.playKind = playKinds[Number(kind)]
      for (const b of document.querySelectorAll('#lookKinds button'))
        b.setAttribute('aria-pressed', String(b === button))
      drawChoices()
    } else if (pick !== undefined) {
      const x = session.pickOptions[Number(pick)]
      const adding = !session.look.some((a) => a.key === x.key)
      changeLook(
        adding
          ? x.kind === 'Mascara'
            ? addLash(session.look, x)
            : [...session.look, x]
          : session.look.filter((a) => a.key !== x.key),
      )
      if (adding) {
        const strip = $('lookStrip')
        const added = strip.querySelector?.(
          '[data-drop="' + session.look.findIndex((y) => y.key === x.key) + '"]',
        )
        if (added) {
          const track = added.closest('.lookTrack')!
          const box = track.getBoundingClientRect(),
            swatch = added.getBoundingClientRect()
          if (swatch.left < box.left) track.scrollLeft += swatch.left - box.left
          else if (swatch.right > box.right) track.scrollLeft += swatch.right - box.right
        }
      }
    } else if (drop !== undefined) changeLook(session.look.filter((_, i) => i !== Number(drop)))
    else if (button.id === 'evenLook') changeLook(session.look.map((x) => ({ ...x, weight: 30 })))
    else if (button.id === 'clearLook') changeLook([])
    else if (button.id === 'undoLook' && session.previousLook) changeLook(session.previousLook, true)
  }

  $('lookQuery').oninput = $('lookFamily').onchange = drawChoices

  $('playground').onclick = () => navigate(false, false, true)
}
