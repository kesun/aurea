import { $, opts } from './controls.ts'
import { session } from './session.ts'
import { updateHairstyles } from '.././stores/hairstyles.ts'
import type { Hair } from './types.ts'
import { matchKit, hairCatalogue } from '../../engines/hair.ts'
import { attrText } from './playground.ts'
import { gridPhoto, esc } from './catalog.ts'
import { placeTag } from './instructions.ts'
import { choicesHTML, checkedValues } from './attributes.ts'
import { hairFlags } from '../../domain/style.ts'
import { setsFor, isFashion } from './wardrobe.ts'
import { edit } from './editor.ts'
import { writeShared } from './sync.ts'
import { endSelection } from './bulk.ts'
import { render } from './collection.ts'

export const cardDivider =
  '<svg class="cardDivider" viewBox="-54 -24 108 48" aria-hidden="true"><use href="#diamondDivider"/></svg>'

export function showHairList() {
  $('addHair').hidden = session.hubbyMode
  const focus = $('hairStyle').value,
    flag = $('hairFilter').value,
    kit = $('hairKit').value
  const query = $('hairQuery').value.trim().toLowerCase()
  const count = hairFilters.filter((id) => $(id).value).length + Number(!!query)
  $('hairActive').textContent = count ? count + ' active' : ''
  $('hairClear').hidden = !$('hairPanel').hidden || !count
  updateHairstyles(session.items, session.hairPrefs, {
    focus,
    flag,
    kit,
    query,
    level: $('hairLevel').value,
    shape: $('hairShape').value,
    time: $('hairTime').value,
  })
}

function portrait(h: Hair) {
  const i = h.id - 1
  return (
    '<span aria-hidden="true" class=hairPortrait style="background-image:url(hair-' +
    (1 + Math.floor(i / 9)) +
    '.webp);background-position:' +
    (i % 3) * 50 +
    '% ' +
    Math.floor((i % 9) / 3) * 50 +
    '%"></span>'
  )
}

export function showHair(h: Hair) {
  session.hairActive = h
  const { matched, missing } = matchKit(h, session.items, $('hairStyle').value)
  $('hairTitle').textContent = h.name
  $('hairContents').innerHTML =
    portrait(h) +
    '<b>' +
    h.level +
    ' · ' +
    h.time +
    ' min</b><p>' +
    h.shape +
    ' · ' +
    h.formality +
    '<br>' +
    h.tags.join(' · ') +
    '</p><p>' +
    h.length +
    ' length · ' +
    h.frame +
    ' framing<br>Ears · ' +
    h.ears +
    '<br>Neck · ' +
    h.neck +
    '</p><p>' +
    h.how +
    '</p><p><b>With glasses</b> ' +
    (h.kit.toLowerCase().includes('headband')
      ? 'Set the band behind the arms of your glasses to avoid pressure above your ears.'
      : 'Put your glasses on first. Leave a little slack at the temples so you can slide the frames off freely.') +
    '</p><h3>Accessories</h3><p>As illustrated · ' +
    h.kit +
    '</p>' +
    matched
      .map(
        ({ p, count, optional }) =>
          '<div class=hairMatch>' +
          (p.cover ? '<img alt="" src="' + attrText(gridPhoto(p.cover)) + '">' : '') +
          '<div>' +
          placeTag(p.place || 'No location') +
          ' ' +
          esc([p.brand, p.name, p.format, p.colourLabel].filter(Boolean).join(' · ')) +
          '<small>' +
          count +
          ' × ' +
          (optional ? 'Optional accent' : 'Essential') +
          '</small></div></div>',
      )
      .join('') +
    (missing.length
      ? '<p>Still needed · ' + missing.join(', ') + '</p>'
      : '<p>You have the essentials.</p>') +
    '<h3>My preferences</h3>'
  $('hairFlags').innerHTML = choicesHTML(hairFlags, session.hairPrefs[h.id])
  for (const el of $('hairFlags').querySelectorAll('input')) el.disabled = session.hubbyMode
  $('saveHair').hidden = session.hubbyMode
  if (!$('hairDialog').open) $('hairDialog').showModal()
  $('hairDialog').scrollTop = 0
}

const hairFilters = ['hairLevel', 'hairShape', 'hairTime', 'hairStyle', 'hairFilter', 'hairKit']
export function bindHairstyles() {
  $('hairFilter').innerHTML = '<option value="">All preferences</option>' + opts(hairFlags)

  $('addHair').onclick = () => {
    if (session.hubbyMode) return
    session.wardrobeSets = setsFor(session.items.filter(isFashion))
    edit()
    $('kind').value = 'Hair accessories'
    $('kind').onchange!(new Event('change'))
    $('styleEditor').open = true
  }

  $('hairGrid').onclick = (e) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>('[data-hair]')
    if (tile) showHair(hairCatalogue[Number(tile.dataset.hair) - 1])
  }

  $('hairClose').onclick = () => $('hairDialog').close()

  $('saveHair').onclick = () => {
    if (session.hubbyMode || session.busy || !session.hairActive) return
    const next = { ...session.hairPrefs, [session.hairActive.id]: checkedValues('hairFlags') }
    writeShared(session.items, () => $('hairDialog').close(), true, next)
  }

  for (const id of hairFilters) $(id).onchange = showHairList

  $('hairQuery').oninput = showHairList

  $('hairClear').onclick = $('hairReset').onclick = () => {
    $('hairQuery').value = ''
    for (const id of hairFilters) $(id).value = ''
    showHairList()
  }

  $('hairHome').onclick = () => {
    if (session.selecting) endSelection()
    session.hairView = true
    render()
  }

  $('wardrobeHome').onclick = () => {
    session.hairView = false
    render()
  }
}
