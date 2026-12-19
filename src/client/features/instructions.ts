import { esc } from './catalog.ts'
import { $ } from './controls.ts'
import { session } from './session.ts'
import { aesthetics, steps } from '../../engines/makeup.ts'
import { browPans, lashCurl } from '../../domain/products.ts'
import { guideDetail, lookSwatch } from './lookPhotos.ts'

export function placeTag(place: string) {
  if (!place?.trim()) return ''
  return (
    '<span class="placeTag"><svg width="10" height="12" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M8 18Q1 10 1 7.8a7 7 0 0 1 14 0Q15 10 8 18Z"/><circle cx="8" cy="7.5" r="2.3"/></svg>' +
    esc(place.trim()) +
    '</span>'
  )
}

export function setGuideSteps(open: boolean) {
  for (const step of $('lookGuide').querySelectorAll?.<HTMLDetailsElement>('li details') || [])
    step.open = open
}

export function drawGuide() {
  const guide = $('lookGuide')
  const style = session.look.find((x) => typeof x.style === 'string')?.style
  const theme = aesthetics.find((a) => a.name === style)
  guide.hidden = !theme
  if (!theme) {
    guide.innerHTML = ''
    return []
  }
  const has = (k: string) => session.look.some((x) => x.kind === k)
  const lineWith = session.look
    .filter((x) => ['wash', 'crease', 'depth'].includes(x.role!) && !x.shine)
    .sort((a, b) => a.lightness! - b.lightness!)[0]
  const guideItems = session.look.flatMap((x) => {
    const entries = [x]
    if (x.clearBrow) entries.push(x.clearBrow)
    if (x.clearFinish) entries.push(Object.assign(x.clearFinish, { role: 'setting', style: x.style }))
    return entries
  })
  const ordered = Object.keys(steps)
    .map((role) => guideItems.find((x) => x.role === role && x.style === style))
    .filter((x) => x !== undefined)
  const openRoles = new Set(
    Array.from(
      guide.querySelectorAll?.<HTMLDetailsElement>('li details[open]') || [],
      (step) => step.dataset.role,
    ),
  )
  const cards = ordered
    .map((x) => {
      const [title, direction] = steps[x.role as keyof typeof steps]
      let text = x.role === 'Blush' ? theme.blush : theme[x.role as keyof typeof theme] || direction
      if (x.role === 'Eyebrow' && session.look.some((y) => y.role === 'tail'))
        text = 'Check against your brow hair. Feather the lighter shade from the front to the arch.'
      if (x.role === 'browStyle' && x.format === 'Wax')
        text = 'Use a spoolie to smooth a small amount of wax through the brows and shape the hairs.'
      if (x.role === 'Eyebrow' && !session.look.some((y) => y.role === 'tail') && browPans(x.kind, x.format))
        text = 'Use an angled brush to fill sparse areas with light strokes of powder.'
      if (x.role === 'Face primer') {
        const action =
          x.format === 'Spray'
            ? 'Mist lightly following the bottle directions.'
            : x.purpose === 'Colour correcting'
              ? 'Tap a thin layer only where the tint helps even out discolouration.'
              : x.purpose === 'Gripping'
                ? 'Pat on a thin layer and wait until it feels tacky.'
                : x.purpose === 'Mattifying'
                  ? 'Smooth a thin layer over areas prone to shine.'
                  : 'Smooth a thin layer over the areas that need priming.'
        text =
          'After skincare and sunscreen have settled, apply primer. ' +
          action +
          (x.purpose === 'Gripping' && x.format !== 'Spray' ? '' : ' Let it set before the next step.')
      }
      if (x.role === 'Contour' && x.checkDepth)
        text =
          'Optional · This pan photographed lighter than the foundation. Test it on your cheek first. If it creates a soft shadow, blend upward under the cheekbone. Otherwise skip it.'
      if (x.role === 'Contour' && session.look.some((y) => y.role === 'hollow'))
        text = 'Check both colours against your skin. Blend this softer shadow under the cheekbone first.'
      if (x.role === 'lower' && style === 'Goth')
        text = 'Smudge beneath the lower lashes, keeping the deepest smoke at the outer corner.'
      if (x.role === 'lower' && style === 'Bold')
        text = 'Draw a narrow stripe under the outer lashes to echo the colour on the lid.'
      if (x.role === 'wash' && x.shine && style !== 'Y2K')
        text += ' Keep the shine in a narrow band near the lashes.'
      if (x.role === 'Eyeliner' && style === 'Natural')
        text =
          'Dot colour between the outer upper lash roots. Check with eyes open and stop once the lashes look fuller.'
      if (
        x.role === 'crease' &&
        Number(x.lightness) > Number(session.look.find((y) => y.role === 'wash')?.lightness)
      )
        text = 'Feather this lighter shade along the upper edge of the lid colour to soften the transition.'
      if (x.role === 'crease' && x.shine)
        text =
          'Keep the reflective colour low, close to the outer upper lashes. Blend sideways in a short stroke.'
      if (x === lineWith && !has('Eyeliner'))
        text +=
          theme.name === 'Goth'
            ? ' Extend the outer upper lashes with a dark, sharply angled flick of shadow.'
            : ' Smudge a little along the outer upper lashes for soft definition.'
      if (x.role === 'Lip' && session.look.some((y) => y.role === 'lipTop'))
        text = 'Apply a thin layer of lip colour and let it settle before adding gloss.'
      if (x.role === 'Lip' && x.format === 'Lip liner') text = 'Trace the lip edge and feather inward.'
      if (x.role === 'lashBase' && (x.format === lashCurl || x.effect === 'Curl hold'))
        text = 'After curling, comb a light layer from the roots upwards to hold the lift before mascara.'
      if (x.role === 'lashes')
        text =
          theme.name === 'Coquette'
            ? 'Lift the centre lashes upwards for a rounded, fluttery shape.'
            : theme.name === 'Natural'
              ? 'Use one light coat and separate the lashes.'
              : theme.name === 'Goth' || theme.name === 'Bold'
                ? 'Concentrate colour at the roots and fan the outer lashes outward.'
                : direction
      if (x.role === 'setting' && /spray/i.test(x.format))
        text = 'Mist lightly to finish, following the product directions.'
      const detail = [x.name, guideDetail(x)].filter(Boolean).join(' · ')
      const index = session.look.findIndex((y) => y === x || y.clearBrow === x || y.clearFinish === x)
      return (
        '<li>' +
        lookSwatch(x, index, guideDetail(x)) +
        '<details data-role="' +
        x.role +
        '"' +
        (openRoles.has(x.role) ? ' open' : '') +
        '><summary><span><b>' +
        title +
        '</b> · ' +
        placeTag(x.place) +
        esc(detail) +
        '</span></summary><p>' +
        text +
        '</p></details></li>'
      )
    })
    .join('')
  const notes = []
  if (has('Eyeshadow') || has('Eyeliner'))
    notes.push(
      'Look straight into a mirror at eye level with your brows relaxed. Check each layer with both eyes open and adjust each side for the same visible width.',
    )
  if (has('Foundation'))
    notes.push('To use a different base, pick your match under Foundation before generating again.')
  if (!has('Foundation') && !has('Face primer'))
    notes.push('Start with bare skin or your usual matched base.')
  if (!has('Lip'))
    notes.push(
      (session.playRows.some((p) => p.kind === 'Lip')
        ? 'Optional lip pairing'
        : 'No lip products saved. Optional pairing') +
        ' — ' +
        theme.lipTip +
        '.',
    )
  const expanded = guide.querySelector?.<HTMLDetailsElement>('.guideTips')?.open
  guide.innerHTML =
    '<summary>' +
    theme.name +
    ' · How to apply</summary><div class=guideTools><details class=guideTips' +
    (expanded ? ' open' : '') +
    '><summary>Look tips</summary><p>' +
    theme.mood +
    '. ' +
    notes.join(' ') +
    '</p><small>Widths show relative emphasis within each row. Drag the dividers to adjust.</small></details><button type=button data-steps=expand>Expand all</button><button type=button data-steps=collapse>Collapse all</button></div><ol>' +
    cards +
    '</ol>'
  const list = guide.querySelector?.('ol')
  if (list && ordered.length) {
    list.style.setProperty('--twoRows', String(Math.ceil(ordered.length / 2)))
    list.style.setProperty('--threeRows', String(Math.ceil(ordered.length / 3)))
  }
  return ordered
}
export function bindInstructions() {
  $('lookGuide').onclick = (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-steps]')
    if (action) setGuideSteps(action.dataset.steps === 'expand')
  }
}
