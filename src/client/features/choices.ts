import { $, finishIcon, clearChip } from './controls.ts'
import { session } from './session.ts'
import { playSources, shadePhotos, playKinds, attrText } from './playground.ts'
import { isFashion } from './wardrobe.ts'
import { clearPick, asAegyo, aegyoLiner, reflectiveFinishes } from '../../engines/makeup.ts'
import type { LookPick } from './types.ts'
import { saveLook } from './coverage.ts'
import { drawLook } from './look.ts'
import { lashMulti } from '../../domain/products.ts'
import { colourFamily } from '../../engines/colour.ts'
import { esc } from './catalog.ts'

export function renderPlayground() {
  $('title').textContent = 'Playground'
  $('summary').textContent = ''
  session.playRows = playSources(
    session.items.filter((p) => !isFashion(p)),
    shadePhotos,
  )
  // Refresh the display details of a look restored from an older session.
  const currentShades = new Map(
    session.playRows.flatMap((p) =>
      p.shades.length ? p.shades.map((x) => [x.key, x]) : [[p.key, clearPick(p)]],
    ),
  )
  // A saved look or Undo must not bring back a product that is no longer available.
  const availableKeys = new Set(session.playRows.map((p) => p.key))
  function availablePicks(picks: LookPick[]) {
    return picks
      .filter((x) => currentShades.has(x.key) || currentShades.has(x.key?.replace(/-(base|top)$/, '')))
      .map((x) => {
        if (x.clearFinish && !availableKeys.has(x.clearFinish!.key)) {
          x = { ...x }
          delete x.clearFinish
        }
        if (x.clearBrow && !availableKeys.has(x.clearBrow!.key)) {
          x = { ...x }
          delete x.clearBrow
        }
        return x
      })
  }
  if (session.revision >= 0) {
    session.look = availablePicks(session.look)
    if (session.previousLook) session.previousLook = availablePicks(session.previousLook)
    saveLook()
  }
  for (const x of session.look) {
    const saved = currentShades.get(x.key) || currentShades.get(x.key?.replace(/-(base|top)$/, ''))
    if (saved) {
      const source = x.kind === 'Aegyo sal' ? asAegyo(saved) : saved
      x.productKey = source.productKey
      x.name = source.name
      x.place = source.place
      x.purpose = source.purpose
      x.finish = source.finish
      x.detail = source.detail
      x.label = source.label
    }
    if (x.clearFinish) {
      const product = session.playRows.find((p) => p.key === x.clearFinish!.key)
      if (product) x.clearFinish.name = product.name
    }
    if (x.clearBrow) {
      const brow = session.playRows.find((p) => p.key === x.clearBrow!.key)
      if (brow)
        Object.assign(x.clearBrow, {
          finish: brow.surface,
          name: brow.name,
          place: brow.place,
          detail: [brow.finish && brow.finish + ' hold'].filter(Boolean).join(' · '),
        })
    }
  }
  $('surprise').disabled = !session.playRows.some((p) =>
    p.kind === 'Mascara' ? p.shades.some((s) => s.role === 'lashes') : p.shades.length && p.kind !== 'Other',
  )
  const counts = new Map(playKinds.map((k) => [k, 0]))
  for (const p of session.playRows) counts.set(p.kind, counts.get(p.kind)! + (p.shades.length || 1))
  counts.set(
    'Aegyo sal',
    counts.get('Aegyo sal')! + session.playRows.flatMap((p) => p.shades).filter(aegyoLiner).length,
  )
  if (!counts.get(session.playKind)) session.playKind = session.playRows[0]?.kind || 'Eyeshadow'
  $('lookKinds').innerHTML = playKinds
    .map(
      (k, i) =>
        '<button data-kind="' +
        i +
        '" aria-pressed="' +
        (session.playKind === k) +
        '" ' +
        (counts.get(k) ? '' : 'disabled') +
        '>' +
        k +
        '<small>' +
        counts.get(k) +
        '</small></button>',
    )
    .join('')
  drawLook()
  drawChoices()
}

export function drawChoices() {
  const q = $('lookQuery').value.trim().toLowerCase(),
    colour = $('lookFamily').value
  session.pickOptions = []
  const chosen = new Set(session.look.map((x) => x.key))
  let html = ''
  for (const p of session.playRows) {
    const borrowed = session.playKind === 'Aegyo sal' && p.kind === 'Eyeliner'
    if (p.kind !== session.playKind && !borrowed) continue
    let pans = ''
    const choices =
      !p.shades.length && !borrowed
        ? [clearPick(p)]
        : borrowed
          ? p.shades.filter(aegyoLiner).map(asAegyo)
          : p.kind === 'Mascara' && p.format === lashMulti
            ? p.shades.flatMap((x) => [
                { ...x, role: 'lashBase', label: 'Base', key: x.key + '-base' },
                x,
                { ...x, role: 'lashTop', label: 'Top coat', key: x.key + '-top' },
              ])
            : p.shades
    for (const x of choices) {
      const familyName = x.c ? colourFamily(x.c) : 'Clear'
      if (
        (colour && familyName !== colour) ||
        ![x.name, x.format, x.detail, x.place, x.c, familyName].join(' ').toLowerCase().includes(q)
      )
        continue
      const i = session.pickOptions.push(x) - 1
      const title = attrText([x.place, x.name, x.label, x.detail, x.c].filter(Boolean).join(' · '))
      pans +=
        '<button data-pick="' +
        i +
        '" aria-label="' +
        title +
        '" title="' +
        title +
        '" aria-pressed="' +
        chosen.has(x.key) +
        '">' +
        (x.c ? '<i style="--paint:' + x.c + '">' + finishIcon(x.finish) + '</i>' : clearChip(x.finish)) +
        esc(x.label || familyName) +
        (x.finish ? '<small>' + esc(x.finish) + '</small>' : '') +
        '</button>'
    }
    if (pans)
      html +=
        '<div class=lookProduct><h3>' +
        esc(p.kind === 'Mascara' ? [p.name, p.finish].filter(Boolean).join(' · ') : p.name) +
        '</h3><div class=lookPans>' +
        pans +
        '</div></div>'
  }
  $('lookChoices').innerHTML =
    html ||
    (session.playRows.length
      ? '<p>No matching shades. Try another colour or search.</p>'
      : '<p>Add a makeup product with shades in Collection to start a look.</p>')
}
