import type { LookPick } from './types.ts'
import type { MakeupSource } from '../../engines/makeup.ts'
import { aesthetics, steps, reflectiveFinishes } from '../../domain/makeupGuide.ts'
import { browPans, falseLashes, lashCurl, settingKind, stylingBrow } from '../../domain/products.ts'

const order = Object.keys(steps)

function manualRole(x: LookPick, eyes: number) {
  if (x.kind === 'Eyeshadow') {
    if (!eyes) return 'wash'
    if (reflectiveFinishes.includes(x.finish)) return 'gleam'
    return eyes === 1 ? 'crease' : 'depth'
  }
  if (x.kind === settingKind) return 'setting'
  if (stylingBrow(x)) return 'browStyle'
  if (x.kind === 'Lip' && x.format === 'Lip liner') return 'lipEdge'
  if (x.kind === 'Aegyo sal')
    return x.purpose === 'Shading' ? 'aegyoShade' : x.purpose === 'Sparkle' ? 'aegyoGleam' : 'aegyoLight'
  return x.kind
}

export function applicationCards(picks: LookPick[]) {
  let eyes = 0
  const look = picks.map((x) => {
    const role = x.role || manualRole(x, eyes)
    if (x.kind === 'Eyeshadow') eyes++
    return { ...x, role, shine: x.shine ?? reflectiveFinishes.includes(x.finish) }
  })
  const ordered = guideEntries(look).sort((a, b) => order.indexOf(a.role!) - order.indexOf(b.role!))
  return cardsFor(look, ordered)
}

function guideEntries(look: LookPick[]) {
  return look.flatMap((x) => {
    const entries = [x]
    if (x.clearBrow) entries.push(x.clearBrow)
    if (x.clearFinish) entries.push({ ...x.clearFinish, role: 'setting', style: x.style })
    return entries
  })
}
function cardsFor(look: LookPick[], ordered: LookPick[]) {
  const has = (k: string) => look.some((x) => x.kind === k)
  const lineWith = look
    .filter((x) => ['wash', 'crease', 'depth'].includes(x.role!) && !x.shine)
    .sort((a, b) => a.lightness! - b.lightness!)[0]

  return ordered.map((x) => {
    const style = x.style
    const theme = aesthetics.find((a) => a.name === style)
    const [stepTitle, direction] = steps[x.role as keyof typeof steps] ?? [
      x.kind,
      'Follow the application instructions for this product.',
    ]
    const title =
      x.kind === falseLashes ? (x.role === 'lowerLashes' ? stepTitle : 'False eyelashes · Upper') : stepTitle
    let text =
      x.role === 'Blush'
        ? (theme?.blush ?? 'Blend a light layer over the cheeks, softening the edges towards the temples.')
        : theme?.[x.role as keyof (typeof aesthetics)[number]] || direction
    if (x.role === 'Eyebrow' && look.some((y) => y.role === 'tail'))
      text = 'Check against your brow hair. Feather the lighter shade from the front to the arch.'
    if (x.role === 'browStyle' && x.format === 'Wax')
      text = 'Use a spoolie to smooth a small amount of wax through the brows and shape the hairs.'
    if (x.role === 'Eyebrow' && !look.some((y) => y.role === 'tail') && browPans(x.kind, x.format))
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
    if (x.role === 'Contour' && look.some((y) => y.role === 'hollow'))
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
    if (x.role === 'crease' && Number(x.lightness) > Number(look.find((y) => y.role === 'wash')?.lightness))
      text = 'Feather this lighter shade along the upper edge of the lid colour to soften the transition.'
    if (x.role === 'crease' && x.shine)
      text =
        'Keep the reflective colour low, close to the outer upper lashes. Blend sideways in a short stroke.'
    if (theme && x === lineWith && !has('Eyeliner'))
      text +=
        style === 'Goth'
          ? ' Extend the outer upper lashes with a dark, sharply angled flick of shadow.'
          : ' Smudge a little along the outer upper lashes for soft definition.'
    if (x.role === 'Lip' && look.some((y) => y.role === 'lipTop'))
      text = 'Apply a thin layer of lip colour and let it settle before adding gloss.'
    if (x.role === 'Lip' && x.format === 'Lip liner') text = 'Trace the lip edge and feather inward.'
    if (x.role === 'lashBase' && has(falseLashes))
      text =
        'Comb a light layer of primer through your natural lashes. Follow the primer’s drying instructions before adding false lashes.'
    else if (x.role === 'lashBase' && (x.format === lashCurl || x.effect === 'Curl hold'))
      text = 'After curling, comb a light layer from the roots upwards to hold the lift before mascara.'
    if (x.kind === falseLashes && x.role === 'lashes')
      text =
        'Follow the attachment instructions for this pair. Check the placement on both eyes with your eyes open.'
    else if (x.role === 'lashes')
      text =
        style === 'Coquette'
          ? 'Lift the centre lashes upwards for a rounded, fluttery shape.'
          : style === 'Natural'
            ? 'Use one light coat and separate the lashes.'
            : style === 'Goth' || style === 'Bold'
              ? 'Concentrate colour at the roots and fan the outer lashes outward.'
              : direction
    if (x.role === 'setting' && /spray/i.test(x.format))
      text = 'Mist lightly to finish, following the product directions.'
    const index = look.findIndex((y) => y === x || y.clearBrow === x || y.clearFinish?.key === x.key)
    const extra =
      look[index]?.clearBrow === x
        ? 'clearBrow'
        : look[index]?.clearFinish?.key === x.key
          ? 'clearFinish'
          : ''
    return { x, index, title, text: String(text), extra }
  })
}
export function guideFor(look: LookPick[], playRows: MakeupSource[]) {
  const style = look.find((x) => typeof x.style === 'string')?.style
  const theme = aesthetics.find((a) => a.name === style)
  if (!theme) return null
  const has = (k: string) => look.some((x) => x.kind === k)
  const guideItems = guideEntries(look)
  const ordered = order
    .map((role) => guideItems.find((x) => x.role === role && x.style === style))
    .filter((x) => x !== undefined)
  const cards = cardsFor(look, ordered)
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
      (playRows.some((p) => p.kind === 'Lip')
        ? 'Optional lip pairing'
        : 'No lip products saved. Optional pairing') +
        ' — ' +
        theme.lipTip +
        '.',
    )
  return { theme, notes, ordered, cards }
}
