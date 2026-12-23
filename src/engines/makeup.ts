import { beautyAffinity, type BeautyStyle } from './beauty.ts'
import { oklch, shadeGap, type Colour } from './colour.ts'
import {
  isLashProduct,
  usesPans,
  browPans,
  stylingBrow,
  falseLashes,
  lashMulti,
  lashCurl,
  settingKind,
} from '../domain/products.ts'
interface Identity {
  key: string
  kind: string
  name: string
  place: string
  format: string
  finish: string
  surface?: string
  productKey?: string
  purpose?: string
  effect?: string
  role?: string
  style?: string
  detail?: string
}
interface Swatch extends Identity {
  label?: string
  c: string | null
}
export interface MakeupSource extends Identity {
  styling?: BeautyStyle
  shades: Swatch[]
  surface: string
  c?: undefined
}
interface Tone extends Swatch, Colour {
  shine: boolean
}
type Choice = Tone | MakeupSource | Swatch
type Picked = Swatch & {
  weight: number
  role: string
  style: string
  clearBrow?: Swatch
  clearFinish?: Swatch
  checkDepth?: boolean
}
type Cost<T> = { x: T; cost: number }
type Score = (x: Tone) => number
type Test = (x: Tone) => boolean
type Selected = Tone & Picked

export const reflectiveFinishes = ['Pearlescent', 'Shimmer', 'Metallic', 'Multichrome', 'Glitter']
export const aesthetics = [
  {
    name: 'Goth' as const,
    eyes: [3, 6],
    layers: { tail: 0.42, pop: 0.18, hollow: 0.32 },
    tail: 'Sharpen the arch and taper the tail to a point.',
    pop: 'Keep the flush muted and close to the outer cheek.',
    hollow: 'Deepen only the hollow nearest the ear for an angular shadow.',
    mood: 'Smoked edges and sharp definition',
    weights: [34, 22, 30, 4],
    face: [64, 22, 9, 5],
    lipTip: 'a deep, opaque lip',
    wash: 'Press colour close to the upper lashes. Blend upwards until a soft smoky edge shows when you look straight ahead.',
    depth:
      'Press the darkest shade along the outer half of the upper lashes. Smudge outwards into a short point.',
    blush: 'Diffuse just a trace below the outer cheekbone.',
    Lip: 'Define the edges, then fill in for a strong, even lip.',
  },
  {
    name: 'Y2K' as const,
    eyes: [1, 5],
    layers: { tail: 0.2, pop: 0.27, hollow: 0 },
    tail: 'Keep the tail fine and elongated.',
    pop: 'Tap the brighter colour over the apples and fade into the sheer base.',
    mood: 'Frosted lids and glossy highlights',
    weights: [55, 13, 6, 17],
    face: [62, 7, 15, 16],
    lipTip: 'a high-shine gloss',
    wash: 'Press a slim ribbon of frost just above the upper lashes. Open your eyes and build only where the colour disappears.',
    gleam: 'Tap a small flash above the inner third of the upper lashes. Keep the brightest spot low.',
    blush: 'Pat a sheer flush on the apples of the cheeks.',
    Lip: 'Concentrate shine in the middle of the lips.',
  },
  {
    name: 'Bold' as const,
    eyes: [2, 7],
    layers: { tail: 0.35, pop: 0.32, hollow: 0.25 },
    tail: 'Define the arch with a clean, angled tail.',
    pop: 'Sweep a narrow band toward the temple, leaving the centre soft.',
    hollow: 'Add a short angled shadow at the outer cheek and blend upward.',
    mood: 'Vivid colour and graphic contrast',
    weights: [51, 16, 17, 6],
    face: [67, 12, 15, 6],
    lipTip: 'a soft lip tint to keep the eyes in focus',
    wash: 'Build a vivid band from the upper lashes outwards. Check the visible width on both eyes before intensifying it.',
    depth:
      'Mark the tip of a short wing with your eyes open. Connect it to the outer lashes and fill the small triangle.',
    blush: 'Sweep a light layer high along the cheekbones.',
  },
  {
    name: 'Natural' as const,
    eyes: [1, 3],
    layers: { tail: 0.14, pop: 0.16, hollow: 0 },
    tail: 'Fill only gaps in the tail with fine strokes.',
    pop: 'Tap a tiny amount into the centre of the flush and diffuse thoroughly.',
    mood: 'Sheer layers and soft definition',
    weights: [69, 22, 0, 0],
    face: [72, 8, 17, 3],
    lipTip: 'a lightly tinted balm',
    wash: 'Sweep a sheer layer along the upper lash line. Use what is left on the brush to fade it upwards.',
    crease: 'Smudge a little along the outer third of the upper lashes. Soften the edge with a clean brush.',
    blush: 'Blend a thin layer into the centre of the cheeks, fading outward.',
  },
  {
    name: 'Soft glam' as const,
    eyes: [2, 6],
    layers: { tail: 0.28, pop: 0.34, hollow: 0.2 },
    tail: 'Feather through the outer third and brush through to soften.',
    pop: 'Blend the deeper tone up the outer cheek into the lighter wash.',
    hollow: 'Blend a little beneath the outer cheekbone, keeping the edge hazy.',
    mood: 'Blended depth with a satin spotlight',
    weights: [45, 24, 12, 10],
    face: [65, 14, 14, 7],
    lipTip: 'a satin lipstick',
    crease:
      'Blend from the outer lash roots towards the outer edge of the iris. Use small circles to fade the colour upwards.',
    gleam:
      'Tap a narrow satin accent just above the lashes at the inner edge of the iris. Soften the edges with a fingertip.',
    blush: 'Blend up and back toward the temples, just above the contour.',
  },
  {
    name: 'Coquette' as const,
    eyes: [2, 5],
    layers: { tail: 0.2, pop: 0.42, hollow: 0 },
    tail: 'Keep the tail soft and gently rounded.',
    pop: 'Press a round pop of colour onto the apples inside the lighter halo.',
    mood: 'Doll-like eyes and a flushed cheek',
    weights: [59, 14, 5, 13],
    face: [60, 5, 26, 9],
    lipTip: 'a soft stain with a glossy centre',
    wash: 'Blend a soft arc along the upper lashes, slightly taller above the pupil. Check the rounded shape with your eyes open.',
    depth: 'Keep the accent close to the outer lashes for a delicate flick.',
    blush: 'Build a rounded flush on the apples, then soften its edges.',
    Lip: 'Tap colour at the centre and blur it toward the edges.',
  },
]
export const steps = {
  'Face primer': [
    'Prime',
    'After skincare and sunscreen have settled, smooth a thin layer over the areas that need priming. Let it set before applying your base.',
  ],
  Foundation: [
    'Base',
    'Check the shade at your jawline. If it blends in, smooth a thin layer from the centre outward.',
  ],
  Concealer: [
    'Conceal',
    'Check the shade against your skin. Tap a small amount where needed and blend the edges.',
  ],
  Contour: [
    'Contour',
    'Only if slightly deeper than your skin, softly shade under the cheekbones and blend upward.',
  ],
  hollow: ['Contour depth', ''],
  Blush: ['Blush', ''],
  pop: ['Blush accent', ''],
  'Highlighter/Illuminator': ['Highlight', 'Tap a little along the tops of the cheekbones, above the blush.'],
  Eyebrow: ['Brows', 'Check against your brow hair. Use short, light strokes only where sparse.'],
  tail: ['Brow tail', ''],
  browStyle: [
    'Brow styling',
    'Brush a little through the hairs in their natural direction. Keep the front light.',
  ],
  wash: [
    'Lid wash',
    'Start at the upper lash line and blend upwards until a thin veil of colour shows with your eyes open.',
  ],
  contrast: [
    'Colour block',
    'Place the contrasting colour from the outer edge of the iris to the outer corner. Keep the edges distinct.',
  ],
  crease: [
    'Outer blend',
    'Start at the outer third of the upper lash line. Blend outwards and slightly up, keeping the colour deepest at the lash roots.',
  ],
  depth: ['Depth', 'Press into the outer lash roots and taper towards the outer edge of the iris.'],
  transition: [
    'Soft edge',
    'With a fluffy brush, skim this lighter shade along the top edge of the colour. Stop once the edge looks soft with your eyes open.',
  ],
  gleam: ['Light', 'Tap a pinpoint of shine just above the lashes, slightly inward from the pupil.'],
  aegyoShade: [
    'Aegyo sal · shadow',
    'Smile to find the raised crescent below your lashes. Trace a faint, short line beneath it and soften the lower edge.',
  ],
  aegyoLight: [
    'Aegyo sal · brighten',
    'Smile and lightly brighten the raised crescent just below your lower lashes. Taper at both ends.',
  ],
  aegyoGleam: [
    'Aegyo sal · glint',
    'Tap a tiny glint on the raised area below the pupil. Keep it off the waterline.',
  ],
  lower: [
    'Lower lash accent',
    'Sweep a thin veil beneath the outer third of the lower lashes and connect it to the outer corner.',
  ],
  inner: ['Inner corner', 'Tap a tiny point of light at the inner corner and blend onto the inner lid.'],
  Eyeliner: [
    'Liner',
    'With eyes open, mark where the flick should end. Draw back towards the outer upper lashes, keeping the line thin. Blink to check for transfer.',
  ],
  lashBase: [
    'Lash base',
    'Comb on a thin layer before mascara. Follow the base instructions for drying time.',
  ],
  lashes: ['Mascara', 'Brush from roots to tips and separate the lashes.'],
  lowerLashes: [
    'False eyelashes · Lower',
    'Follow the directions for the lower pair. Check the spacing against the upper lashes on both eyes.',
  ],
  lashTop: ['Lash top coat', 'Finish with a light coat over mascara, following the product directions.'],
  lipEdge: [
    'Lip liner',
    'Trace the outer edge lightly and feather the line inward before adding lip colour.',
  ],
  Lip: ['Lips', 'Apply a single layer, then blot to keep the eyes in focus.'],
  lipTop: [
    'Gloss topper',
    'Tap clear gloss onto the centre of both lips, then spread it lightly towards the edges.',
  ],
  setting: ['Set', 'Press a light layer onto areas that need shine control.'],
}
export function aegyoLiner(x: Swatch) {
  if (
    x.kind !== 'Eyeliner' ||
    !['Gel liner', 'Gel pot', 'Pencil', 'Retractable pencil', 'Kohl'].includes(x.format)
  )
    return false
  const { lightness, chroma } = oklch(x.c!)
  return lightness >= 0.72 && chroma <= 0.115
}
export function asAegyo<T extends Swatch>(x: T) {
  return x.kind === 'Eyeliner' ? { ...x, kind: 'Aegyo sal' } : x
}
export function paletteMatch(a: Tone, b: Tone) {
  if (a.finish !== b.finish || a.kind !== b.kind) return false
  const powder = (x: Tone) =>
    !x.format ||
    ['Palette', 'Powder palette', 'Pressed single', 'Pressed powder', 'Powder'].includes(x.format)
  if (a.format !== b.format && !(powder(a) && powder(b))) return false
  const brow = a.kind === 'Eyebrow'
  return (
    Math.abs(a.lightness - b.lightness) <= (brow ? 0.025 : 0.035) &&
    shadeGap(a, b) <= (brow ? 0.03 : 0.045) ** 2 &&
    tintDistance(a, b) <= (brow ? 0.022 : 0.032)
  )
}
export function tintDistance(a: Colour, b: Colour) {
  return Math.sqrt(Math.max(0, shadeGap(a, b) - (a.lightness - b.lightness) ** 2))
}
export function clearPick(p: MakeupSource) {
  return {
    key: p.key,
    kind: p.kind,
    name: p.name,
    place: p.place,
    format: p.format,
    purpose: p.kind === 'Face primer' ? p.finish : undefined,
    c: null,
    finish: p.surface || '',
    label: 'Clear',
    detail: [...new Set([p.finish, p.surface].filter(Boolean))].join(' · '),
  }
}
// Chance per category, independent of the number of products or shades owned.
function rates(Goth: number, Y2K: number, Bold: number, Natural: number, softGlam: number, Coquette: number) {
  return { Goth, Y2K, Bold, Natural, 'Soft glam': softGlam, Coquette }
}
const routineRates: Record<string, ReturnType<typeof rates>> = {
  //                      Goth Y2K Bold Natural Soft glam Coquette
  'Face primer': rates(42, 24, 44, 8, 48, 22),
  Foundation: rates(75, 48, 68, 22, 78, 50),
  Concealer: rates(58, 48, 60, 55, 72, 55),
  Contour: rates(68, 32, 55, 7, 52, 15),
  Blush: rates(26, 70, 70, 70, 83, 97),
  'Highlighter/Illuminator': rates(32, 74, 65, 16, 64, 57),
  Eyebrow: rates(80, 56, 72, 52, 76, 55),
  Eyeshadow: rates(94, 82, 94, 32, 91, 74),
  Eyeliner: rates(97, 71, 85, 13, 56, 46),
  'Aegyo sal': rates(6, 29, 16, 9, 21, 55),
  Mascara: rates(87, 77, 89, 65, 90, 85),
  Lip: rates(90, 94, 92, 68, 88, 91),
  [settingKind]: rates(48, 32, 54, 12, 56, 29),
}

export function createCombo(...args: Parameters<typeof selectMakeupShades>) {
  const [, style, prior = [], random = Math.random, , , occasion] = args
  const candidates = selectMakeupShades(...args)
  if (!candidates.length) return candidates
  const theme = aesthetics[style].name
  const adjustment = ['Gala', 'Wedding', 'Party', 'Dinner'].includes(occasion || '')
    ? 10
    : occasion === 'Travel'
      ? -12
      : occasion === 'Work'
        ? -5
        : 0
  const group = (kind: string) => (isLashProduct(kind) ? 'Mascara' : kind)
  const chance = (kind: string) => routineRates[kind][theme]
  const brow = candidates.find((x) => x.clearBrow)?.clearBrow
  const finish = candidates[0].clearFinish
  const groups = new Set(candidates.map((x) => group(x.kind)))
  if (brow) groups.add('Eyebrow')
  if (finish) groups.add(settingKind)
  const keep = new Set<string>()
  for (const kind of groups) {
    if (random() * 100 < Math.min(99, chance(kind) + adjustment)) keep.add(kind)
  }
  for (const x of prior) if (!x.style && candidates.some((y) => y.key === x.key)) keep.add(group(x.kind))

  // Keep at least one wearable choice, even in a very small collection.
  const wearable = candidates
    .map((x) => group(x.kind))
    .filter((k) => k !== 'Face primer' && k !== settingKind)
  if (wearable.length && !wearable.some((k) => keep.has(k)))
    keep.add(wearable.reduce((best, k) => (chance(k) > chance(best) ? k : best)))
  if (!wearable.length) keep.add(group(candidates[0].kind))
  const face = ['Foundation', 'Concealer', 'Blush', 'Contour', 'Highlighter/Illuminator']
  if (wearable.length && !face.some((kind) => keep.has(kind))) {
    for (const kind of ['Face primer', settingKind])
      if (!prior.some((x) => !x.style && x.kind === kind)) keep.delete(kind)
  }
  const routine = candidates.filter((x) => keep.has(group(x.kind)))
  for (const x of routine) {
    delete x.clearBrow
    delete x.clearFinish
  }
  if (brow && keep.has('Eyebrow')) (routine.find((x) => x.kind === 'Eyebrow') || routine[0]).clearBrow = brow
  if (finish && keep.has(settingKind)) routine[0].clearFinish = finish
  return routine
}

export function selectMakeupShades(
  sources: MakeupSource[],
  style: number,
  prior: (Swatch & Partial<Picked>)[] = [],
  random = Math.random,
  onePalette = false,
  affinity?: (choice: Choice) => number,
  occasion = '',
) {
  const theme = aesthetics[style],
    name = theme.name,
    result: Selected[] = []
  const completed: Picked[] = result
  const preferences = sources.map((p) => (p.styling ? beautyAffinity(p.styling, name, occasion) : 0))
  const products: Tone[][] = sources.map((p) =>
    p.shades.map((x) => ({
      ...x,
      ...(x.c ? oklch(x.c!) : { lightness: 0, chroma: 0, hue: 0 }),
      shine: reflectiveFinishes.includes(x.finish),
    })),
  )
  const pool = products.flat()
  const owner = new Map<string, number>()
  products.forEach((shades, i) => shades.forEach((x) => owner.set(x.key, i)))
  sources.forEach((p, i) => owner.set(p.key, i))
  const previousProducts = new Set(prior.map((x) => owner.get(x.productKey || x.key)))
  for (const item of prior) if (item.clearFinish) previousProducts.add(owner.get(item.clearFinish.key))
  const used = new Set(prior.map((x) => x.key))
  // A category can draw from one multi-shade product or the pool of singles.
  function compatible(first: Choice | undefined, x: Choice) {
    if (!onePalette || !first?.c || !x.c) return true
    const a = owner.get(first.key),
      b = owner.get(x.key)
    return a === b || (products[a!].length === 1 && products[b!].length === 1)
  }
  function allowed(kind: string, x: Tone) {
    return (
      !onePalette ||
      compatible(
        result.find((y) => y.kind === kind && y.c),
        x,
      )
    )
  }
  const available = (kind: string) => pool.filter((x) => x.kind === kind)
  // Hue is unreliable for nearly neutral shades. Compare the chromatic component only.
  const tint = (a: Colour | undefined, b: Colour | undefined) => (a && b ? tintDistance(a, b) : 0)
  // Weight each product by its best compatible candidate, then choose within it.
  // A large palette should not win just because it has more pans or pairs.
  function drawWeighted<T extends { weight: number }>(rows: T[]) {
    if (rows.length === 1) return rows[0]
    const sorted = rows.sort((a, b) => a.weight - b.weight)
    let ticket = random() * sorted.reduce((sum, r) => sum + r.weight, 0)
    for (const row of sorted) if ((ticket -= row.weight) < 0) return row
    return sorted.at(-1)!
  }
  function sample<T extends Cost<Choice>>(candidates: T[], role: string, width = 0.055) {
    if (!candidates.length) return
    const best = candidates.reduce((v, r) => Math.min(v, r.cost), Infinity)
    const groups = new Map<number | undefined, { rows: (T & { weight: number })[]; weight: number }>(),
      last = prior.find((x) => x.role === role)
    for (const row of candidates) {
      const gap = (row.cost - best) / width
      if (gap > 3.5) continue
      const id = owner.get(row.x.key)
      if (!groups.has(id)) groups.set(id, { rows: [], weight: 0 })
      const group = groups.get(id)!
      const fit = Math.exp(-gap + (id === undefined ? 0 : preferences[id]) + (affinity?.(row.x) ?? 0))
      group.weight = Math.max(group.weight, fit)
      const repeat = used.has(row.x.key) || last?.c === row.x.c
      group.rows.push({ ...row, weight: fit * (repeat ? 0.12 : 1) })
    }
    const groupsList = Array.from(groups, ([id, group]) => {
      if (previousProducts.has(id)) group.weight *= role === 'Eyebrow' ? 0.035 : 0.16
      return group
    })
    return drawWeighted(drawWeighted(groupsList).rows)
  }
  // Keep the normal style draw, then look only among pans eligible for this step.
  function preferPalette(pick: Cost<Tone>, candidates: Cost<Tone>[]) {
    const target = pick.x
    if (!['Eyeshadow', 'Blush'].includes(target.kind)) return target
    const palette = (x: Tone) =>
      products[owner.get(x.key)!].length > 1 && (!x.format || usesPans(x.kind, x.format))
    const open = new Set(
      result.filter((x) => x.kind === target.kind && palette(x)).map((x) => owner.get(x.key)),
    )
    if (open.has(owner.get(target.key)) || (!open.size && palette(target))) return target
    let choice = target,
      best = Infinity
    for (const { x, cost } of candidates) {
      if (!palette(x) || (open.size && !open.has(owner.get(x.key)))) continue
      if (preferences[owner.get(x.key)!] + 0.5 < preferences[owner.get(target.key)!]) continue
      if (cost > pick.cost + 0.035 || !paletteMatch(target, x)) continue
      const gap = shadeGap(target, x)
      if (gap < best) {
        choice = x
        best = gap
      }
    }
    return choice
  }
  function choose(kind: string, role: string, weight: number, score: Score, test: Test = () => true) {
    if (!weight) return
    const candidates = available(kind)
      .filter((x) => allowed(kind, x) && test(x))
      .map((x) => ({ x, cost: score(x) }))
    const pick = sample(candidates, role)
    if (!pick) return
    const x = preferPalette(pick, candidates)
    result.push({ ...x, role, style: name, weight })
    return result[result.length - 1]
  }
  const [low, high] = theme.eyes
  const limit = low + Math.floor(random() * (high - low + 1))
  const [wash, crease, depth, gleam] = theme.weights
  const shadows = available('Eyeshadow')
  const lights = shadows.map((x) => x.lightness).sort((a, b) => a - b)
  const level = (q: number) => lights[Math.floor(q * (lights.length - 1))]
  const lid = choose('Eyeshadow', 'wash', wash, (x) => {
    const l = x.lightness,
      c = x.chroma
    const matte = x.finish === 'Pearlescent' ? 0.08 : x.shine ? 0.21 : 0
    const glitter = x.finish === 'Glitter' ? 0.4 : 0
    switch (name) {
      case 'Goth':
        return Math.abs(l - level(0.19)) + matte + c * 0.45 + glitter
      case 'Y2K':
        return Math.abs(l - level(0.8)) + (x.shine ? 0 : 0.32) + glitter - c * 0.3
      case 'Bold':
        return -2 * c + glitter
      case 'Natural':
        return Math.abs(l - level(0.68)) + 2.4 * c + matte
      case 'Coquette':
        return Math.abs(l - level(0.83)) + matte + glitter
      default:
        return Math.abs(l - level(0.65)) + c * 0.7 + matte
    }
  })
  if (lid) {
    const distinct = (x: Tone) =>
      result.length < limit && result.every((y) => y.key !== x.key && shadeGap(x, y) > 0.0012)
    const addLight = () =>
      choose(
        'Eyeshadow',
        'gleam',
        gleam,
        (x) => tint(lid, x) * 1.5 - x.lightness * 0.6 + (x.finish === 'Glitter' && name !== 'Y2K' ? 0.1 : 0),
        (x) => distinct(x) && x.shine && x.lightness >= lid.lightness - 0.04,
      )
    const frost = ['Y2K', 'Coquette'].includes(name) || (name === 'Soft glam' && random() < 0.5)
    if (frost) addLight()
    const step = name === 'Natural' ? 0.085 : name === 'Goth' ? 0.09 : 0.14
    if (name === 'Bold' && (limit >= 5 || random() < 0.6)) {
      choose(
        'Eyeshadow',
        'contrast',
        20,
        (x) => -tint(lid, x) - x.chroma,
        (x) => distinct(x) && x.chroma > 0.075 && tint(lid, x) > 0.12 && x.finish !== 'Glitter',
      )
    }
    const mid = choose(
      'Eyeshadow',
      'crease',
      crease,
      (x) => Math.abs(lid.lightness - step - x.lightness) + tint(lid, x) * 0.85 + (x.shine ? 0.22 : 0),
      (x) => distinct(x) && x.lightness < lid.lightness - 0.035 && x.finish !== 'Glitter',
    )
    if (!mid)
      choose(
        'Eyeshadow',
        'crease',
        crease,
        (x) => Math.abs(x.lightness - lid.lightness - 0.13) + tint(lid, x) + (x.shine ? 0.22 : 0),
        (x) => distinct(x) && x.lightness > lid.lightness + 0.035 && x.finish !== 'Glitter',
      )
    const edge = name === 'Goth' ? level(0) : name === 'Bold' ? level(0.07) : level(0.22)
    choose(
      'Eyeshadow',
      'depth',
      depth,
      (x) => Math.abs(x.lightness - edge) + tint(lid, x) * 1.2 + (x.shine ? 0.2 : 0),
      (x) =>
        distinct(x) &&
        x.lightness < (mid || lid).lightness - 0.045 &&
        !['Glitter', 'Metallic', 'Multichrome'].includes(x.finish),
    )
    if (!frost) addLight()
    // Spend any remaining slots on small accents suited to the look.
    const creaseTone = result.find((x) => x.role === 'crease') || lid
    const transition = () =>
      choose(
        'Eyeshadow',
        'transition',
        10,
        (x) => Math.abs(x.lightness - creaseTone.lightness - 0.12) + tint(creaseTone, x) + x.chroma,
        (x) =>
          distinct(x) &&
          !x.shine &&
          x.lightness > creaseTone.lightness + 0.035 &&
          x.chroma < 0.115 &&
          tint(creaseTone, x) < 0.14,
      )
    const lowerTone = result.find((x) => x.role === 'contrast') || lid
    const lower = () =>
      choose(
        'Eyeshadow',
        'lower',
        name === 'Goth' ? 9 : 5,
        (x) => Math.abs(x.lightness - lowerTone.lightness) + tint(lowerTone, x),
        (x) =>
          distinct(x) &&
          x.finish !== 'Glitter' &&
          tint(lowerTone, x) < 0.14 &&
          Math.abs(x.lightness - lowerTone.lightness) < 0.22,
      )
    const inner = () =>
      choose(
        'Eyeshadow',
        'inner',
        4,
        (x) => tint(lid, x) * 0.5 - x.lightness + (x.shine ? 0 : 0.1),
        (x) =>
          distinct(x) &&
          x.finish !== 'Glitter' &&
          x.lightness >= Math.max(0.72, lid.lightness - 0.02) &&
          x.chroma < 0.13,
      )
    const accents = {
      Goth: [lower, transition, inner],
      Y2K: [inner, lower],
      Bold: [lower, inner, transition],
      Natural: [transition],
      'Soft glam': [transition, inner, lower],
      Coquette: [inner, transition],
    }
    for (const add of accents[name]) {
      if (result.length >= limit) break
      add()
    }
    // Keep the total eye area stable as the number of colours changes.
    const scale = theme.weights.reduce((a, b) => a + b, 0) / result.reduce((a, x) => a + x.weight, 0)
    for (const x of result) x.weight *= scale
  }
  const [baseSize, sculpt, flush, glow] = theme.face
  const match = available('Foundation').find((x) => used.has(x.key)) || available('Foundation')[0]
  // Keep skin matches stable across rerolls and preserve a manually chosen shade.
  const concealers = available('Concealer')
  const selected = concealers.find((x) => prior.some((y) => y.key === x.key && !y.style))
  const closest =
    match &&
    concealers
      .filter((x) => shadeGap(x, match) <= 0.12 ** 2)
      .sort((a, b) => shadeGap(a, match) - shadeGap(b, match))[0]
  const concealer =
    selected || closest || (!match && (concealers.find((x) => used.has(x.key)) || concealers[0]))
  const concealSize = name === 'Natural' ? 3 : 5
  if (match)
    result.push({
      ...match,
      role: 'Foundation',
      style: name,
      weight: baseSize - (concealer ? concealSize : 0),
    })
  if (concealer) result.push({ ...concealer, role: 'Concealer', style: name, weight: concealSize })
  // Split the original area only when a compatible partner exists.
  function layer(
    base: Selected | undefined,
    role: string,
    fraction: number,
    maxGap: number,
    maxTint: number,
    allowShine = false,
  ) {
    if (!base || !fraction) return
    const share = Math.max(1, base.weight * fraction)
    let partner = choose(
      base.kind,
      role,
      share,
      (x) => tint(base, x) + Math.abs(base.lightness - x.lightness - maxGap * 0.55),
      (x) =>
        x.key !== base.key &&
        (allowShine || !x.shine) &&
        x.finish !== 'Glitter' &&
        base.lightness - x.lightness >= 0.035 &&
        base.lightness - x.lightness <= maxGap &&
        tint(base, x) <= maxTint &&
        (role !== 'hollow' || !match || match.lightness - x.lightness <= 0.25) &&
        (role !== 'lipEdge' || x.format === 'Lip liner'),
    )
    // When the roll picked the accent first, look for a lighter base underneath it.
    if (
      !partner &&
      (role === 'pop' || (role === 'hollow' && (!match || match.lightness - base.lightness <= 0.25))) &&
      base.finish !== 'Glitter'
    ) {
      partner = choose(
        base.kind,
        role,
        share,
        (x) => tint(base, x) + Math.abs(x.lightness - base.lightness - 0.1),
        (x) =>
          x.finish !== 'Glitter' &&
          (allowShine || !x.shine) &&
          (!match || role !== 'hollow' || x.lightness < match.lightness) &&
          x.lightness - base.lightness >= 0.035 &&
          x.lightness - base.lightness <= maxGap &&
          tint(base, x) <= maxTint,
      )
      if (partner) {
        const original = { ...base }
        Object.assign(base, partner, { role: original.role, weight: original.weight })
        Object.assign(partner, original, { role, weight: share })
      }
    }
    if (partner) base.weight -= share
  }
  const target = match ? match.lightness - 0.105 : 0.59
  let contour = choose(
    'Contour',
    'Contour',
    sculpt,
    (x) => Math.abs(x.lightness - target) + x.chroma + (x.shine ? 0.3 : 0),
    (x) => !match || x.lightness < match.lightness,
  )
  // Allow a close photographic mismatch only as a single, conditional skin check.
  if (!contour && match) {
    const deepest = available('Contour')
      .filter((x) => !x.shine && x.lightness <= match.lightness + 0.06)
      .sort((a, b) => a.lightness - b.lightness)[0]
    if (deepest)
      contour = choose(
        'Contour',
        'Contour',
        sculpt,
        () => 0,
        (x) => x === deepest,
      )
    if (contour) contour.checkDepth = true
  }
  if (!contour?.checkDepth && !contour?.shine) layer(contour, 'hollow', theme.layers.hollow, 0.14, 0.045)
  const cheek = choose(
    'Blush',
    'Blush',
    flush,
    (x) =>
      tint(lid, x) +
      (name === 'Coquette' ? -x.chroma * 0.5 : x.chroma * 0.45) +
      (x.shine ? 0.06 : 0) -
      0.38 * x.lightness,
  )
  layer(cheek, 'pop', theme.layers.pop, 0.21, 0.105, true)
  choose(
    'Highlighter/Illuminator',
    'Highlighter/Illuminator',
    glow,
    (x) =>
      tint(cheek || lid, x) -
      x.lightness * 0.5 +
      (x.shine === (name === 'Natural' || name === 'Goth') ? 0.14 : 0),
  )
  // A powder duo can borrow a tail shade if its own pans miss the intended depth or finish.
  const [frontLevel, contrast] = {
    Goth: [0.43, 0.17],
    Y2K: [0.61, 0.09],
    Bold: [0.49, 0.15],
    Natural: [0.58, 0.065],
    'Soft glam': [0.54, 0.11],
    Coquette: [0.63, 0.075],
  }[name]
  const targetFront = frontLevel + ((lid?.lightness ?? 0.55) - 0.55) * 0.18
  // Echo the lid and cheek undertones without copying saturated pigments.
  const browTint = (x: Tone) =>
    [lid, cheek].reduce(
      (sum, tone) => (tone ? sum + tint(x, { ...tone, chroma: Math.min(0.045, tone.chroma) }) : sum),
      0,
    )
  const browCost = (x: Tone, level: number) =>
    Math.abs(x.lightness - level) + browTint(x) * 0.65 + x.chroma * 0.35 + (x.shine ? 0.5 : 0)
  const browOptions = []
  const browPowders = available('Eyebrow').filter((x) => browPans(x.kind, x.format))
  function browTails(front: Tone, local: Tone[]) {
    if (onePalette || !browPans(front.kind, front.format) || !local.length || !local[0]) return local
    const depthError = (x: Tone) => Math.abs(front.lightness - x.lightness - contrast)
    const suitable = (x: Tone, tolerance: number) =>
      !x.shine &&
      front.lightness - x.lightness >= 0.035 &&
      depthError(x) <= tolerance &&
      tint(front, x) <= 0.065
    const own = local.filter((x) => suitable(x, 0.06))
    if (own.length) return own
    // Keep a slightly imperfect pair if the alternative is also a poor fit.
    const score = (x: Tone) => depthError(x) + tint(front, x) + browCost(x, targetFront - contrast) * 0.5
    const better = browPowders.filter((x) => suitable(x, 0.09))
    const best = better.sort((a, b) => score(a) - score(b))[0]
    if (!best) return local
    const close = local.filter(
      (x) =>
        front.lightness - x.lightness >= 0.035 && paletteMatch(best, x) && score(x) <= score(best) + 0.035,
    )
    return close.length ? close : [best]
  }
  for (const shades of products) {
    if (shades[0]?.kind !== 'Eyebrow' || stylingBrow(shades[0])) continue
    const colours = new Set(shades.map((x) => x.c!.toLowerCase()))
    for (const front of shades) {
      const tails =
        colours.size > 1
          ? shades.filter(
              (x) => x.lightness <= front.lightness && x.c!.toLowerCase() !== front.c!.toLowerCase(),
            )
          : [null]
      for (const tail of colours.size > 1
        ? browTails(
            front,
            tails.filter((x): x is Tone => !!x),
          )
        : [null]) {
        const gap = tail ? front.lightness - tail.lightness : 0
        const cost = tail
          ? (browCost(front, targetFront) + browCost(tail, targetFront - contrast)) / 2 +
            Math.abs(gap - contrast) * 0.55 +
            tint(front, tail) * 0.35
          : browCost(front, targetFront - contrast * 0.4)
        const powder = browPans(front.kind, front.format)
        const preferred =
          name === 'Y2K'
            ? ['Pencil', 'Pen'].includes(front.format)
            : name === 'Goth'
              ? !!tail || front.format === 'Pencil'
              : name === 'Bold' || name === 'Natural' || powder
        browOptions.push({ x: front, front, tail, cost: cost + (preferred ? 0 : 0.09) })
      }
    }
  }
  // Styling is optional. Compare tinted products to the selected brow, not the eye shadow.
  let bestBrow = sample(browOptions, 'Eyebrow', 0.09)
  const stylers = sources.filter(stylingBrow)
  const soft = ['Natural', 'Coquette', 'Y2K'].includes(name)
  const strong = ['Goth', 'Bold'].includes(name)
  const gelOnly = name === 'Natural' && stylers.some((p) => p.shades.length) && random() < 0.15
  const shouldStyle =
    !bestBrow || gelOnly || (stylers.length && random() < (strong ? 0.85 : soft ? 0.6 : 0.75))
  const stylingOptions = shouldStyle
    ? stylers.flatMap<Cost<MakeupSource | Tone>>((p) => {
        const desired = strong ? 'Strong' : soft ? 'Light' : 'Medium'
        const holdCost = p.finish === desired ? 0 : p.finish === 'Medium' || !p.finish ? 0.03 : 0.065
        if (!p.shades.length) return [{ x: p, cost: holdCost + (strong ? 0.08 : 0.015) }]
        const front = bestBrow?.front,
          tail = bestBrow?.tail || front
        return products[owner.get(p.key)!].flatMap((x) => {
          if (x.shine) return []
          if (gelOnly && (Math.abs(x.lightness - targetFront) > 0.17 || x.chroma > 0.13)) return []
          if (!front || gelOnly) return [{ x, cost: holdCost + browCost(x, targetFront) }]
          if (!compatible(front, x)) return []
          const tintGap = Math.min(tint(front, x), tint(tail, x))
          const depth = strong ? tail!.lightness : (front.lightness + tail!.lightness) / 2
          if (
            tintGap > 0.075 ||
            x.lightness < tail!.lightness - (soft ? 0.035 : 0.075) ||
            x.lightness > front.lightness + 0.09 ||
            (soft && front.lightness - x.lightness > 0.13)
          )
            return []
          return [{ x, cost: holdCost + tintGap + Math.abs(depth - x.lightness) * 0.6 }]
        })
      })
    : []
  const styler = sample(gelOnly ? stylingOptions.filter((r) => r.x.c) : stylingOptions, 'browStyle')?.x
  if (gelOnly && styler) bestBrow = undefined
  if (bestBrow) {
    const { front, tail } = bestBrow,
      total = name === 'Goth' ? 7 : 5
    const styleShare = styler?.c ? Math.max(1, total * (tail ? 0.15 : 0.2)) : 0
    const accent = tail ? Math.max(1, (total - styleShare) * theme.layers.tail) : 0
    result.push({ ...front, role: 'Eyebrow', style: name, weight: total - styleShare - accent })
    if (tail) result.push({ ...tail, role: 'tail', style: name, weight: accent })
    if (styleShare && styler?.c)
      result.push({ ...styler, role: 'browStyle', style: name, weight: styleShare })
  } else if (styler?.c) result.push({ ...styler, role: 'browStyle', style: name, weight: 4 })
  // Work relative to the matched base when available. Keep the fold shadow soft.
  const skin = match?.lightness ?? 0.75
  const bright = Math.min(0.97, skin + 0.085)
  const aegyo = available('Aegyo sal').concat(available('Eyeliner').filter(aegyoLiner))
  const sparkle = (x: Tone) => x.shine || x.purpose === 'Sparkle' || x.format === 'Liquid glitter'
  function accent(role: string, weight: number, test: Test, score: Score) {
    const candidates = aegyo
      .filter((x) => allowed('Aegyo sal', x) && test(x) && !result.some((y) => y.key === x.key))
      .map((x) => ({ x, cost: score(x) }))
    const picked = sample(candidates, role)?.x
    if (picked) result.push({ ...asAegyo(picked), style: name, role, weight })
    return picked
  }
  const light = accent(
    'aegyoLight',
    name === 'Coquette' ? 6 : 4,
    (x) =>
      !sparkle(x) &&
      x.purpose !== 'Shading' &&
      x.format !== 'Shadow liner' &&
      x.lightness >= skin - 0.015 &&
      x.chroma < 0.135,
    (x) => Math.abs(x.lightness - bright) + tint(x, lid) * 0.4 + (x.kind === 'Eyeliner' ? 0.085 : 0),
  )
  const samePalette = (x: Tone) => (light && owner.get(light.key) === owner.get(x.key) ? -0.07 : 0)
  accent(
    'aegyoShade',
    2,
    (x) =>
      x.kind === 'Aegyo sal' &&
      !sparkle(x) &&
      x.purpose !== 'Brightening' &&
      x.lightness < skin - 0.025 &&
      x.lightness >= skin - 0.26 &&
      x.chroma < 0.11 &&
      (x.chroma < 0.035 || x.hue < 95 || x.hue > 325),
    (x) => Math.abs(x.lightness - skin + 0.12) + x.chroma * 0.5 + samePalette(x),
  )
  if (name !== 'Natural')
    accent(
      'aegyoGleam',
      ['Y2K', 'Coquette'].includes(name) ? 2 : 1,
      (x) => sparkle(x) && x.purpose !== 'Shading' && x.lightness >= skin - 0.1 && x.chroma < 0.16,
      (x) =>
        tint(lid, x) * 0.6 +
        Math.abs(x.lightness - bright) +
        samePalette(x) +
        (x.finish === 'Glitter' && !['Bold', 'Y2K'].includes(name) ? 0.1 : 0),
    )
  choose(
    'Eyeliner',
    'Eyeliner',
    name === 'Goth' ? 9 : 4,
    (x) => x.lightness + tint(lid, x) * 0.5,
    (x) => !aegyoLiner(x) && !result.some((y) => y.key === x.key),
  )
  // A primer or seal alone is not a substitute for a main coat.
  const mascara = available('Mascara')
  const effects = {
    Goth: ['Volumising', 'Lifting'],
    Bold: ['Volumising', 'Lengthening'],
    Y2K: ['Separating', 'Lengthening'],
    Natural: ['Defining', 'Separating'],
    'Soft glam': ['Lifting', 'Lengthening'],
    Coquette: ['Curling', 'Lengthening'],
  }[name]
  const lashPick = (xs: Tone[], role: string, score: Score) =>
    sample(
      xs.map((x) => ({ x, cost: score(x) })),
      role,
    )?.x
  // Pick the type of lash step before the product so owning many pairs
  // doesn't crowd mascara out of the rotation.
  const stylesForLook = {
    Goth: [['Dramatic', 'Cat-eye', 'Spiky'], 0.75, 0.55],
    Bold: [['Dramatic', 'Cat-eye', 'Spiky', 'Doll-eye'], 0.75, 0.5],
    Y2K: [['Spiky', 'Wispy', 'Doll-eye'], 0.6, 0.65],
    Natural: [['Natural'], 0.15, 0],
    'Soft glam': [['Wispy', 'Natural', 'Cat-eye'], 0.45, 0.2],
    Coquette: [['Doll-eye', 'Wispy', 'Natural'], 0.65, 0.7],
  } as const satisfies Record<typeof name, readonly [readonly string[], number, number]>
  const [suitable, frequency, lowerChance] = stylesForLook[name]
  const allPairs = available(falseLashes)
  const pairs = allPairs
    .filter((x) => x.role === 'lashes')
    .filter((x) => (x.effect ? suitable.some((s) => s === x.effect) : name !== 'Natural'))
  const coats = mascara.filter((x) => x.role === 'lashes')
  const usePair = pairs.length > 0 && (!coats.length || random() < frequency)
  const main = lashPick(usePair ? pairs : coats, 'lashes', (x) => {
    if (usePair) return (x.effect ? 0 : 0.06) + (x.c ? tint(x, lid) * 0.38 : 0)
    const effect = effects.includes(x.effect || '') ? 0 : 0.065
    if (!x.c) return effect + (name === 'Natural' ? 0.015 : 0.15)
    const colour =
      name === 'Bold'
        ? tint(x, lid) * 0.45 - x.chroma * 0.4
        : Math.abs(x.lightness - (strong ? 0.24 : soft ? 0.44 : 0.35)) * 0.42 + tint(x, lid) * 0.38
    return effect + colour
  })
  if (main) {
    const other = usePair
      ? mascara
      : mascara.filter((x) => compatible(main, x) && owner.get(x.key) !== owner.get(main.key))
    const base = lashPick(
      other.filter((x) => x.role === 'lashBase' || x.format === lashMulti),
      'lashBase',
      (x) => {
        if (x.format === lashCurl || x.format === lashMulti || x.effect === 'Curl hold') return 0
        return effects.includes(x.effect || '') ? 0.015 : 0.065
      },
    )
    const top = lashPick(
      other.filter(
        (x) =>
          !usePair &&
          compatible(base, x) &&
          (x.role === 'lashTop' || x.format === lashMulti) &&
          owner.get(x.key) !== (base ? owner.get(base.key) : undefined) &&
          main.format !== 'Tubing mascara' &&
          !(main.format === 'Waterproof mascara' && x.effect === 'Waterproofing') &&
          (!x.c || (main.c && tint(x, main) < 0.1 && Math.abs(x.lightness - main.lightness) < 0.23)),
      ),
      'lashTop',
      (x) => (x.effect === 'Shimmer' && !['Bold', 'Y2K'].includes(name) ? 0.16 : 0),
    )
    if (base && main.format !== 'Clear mascara' && (usePair || name !== 'Natural' || random() < 0.35))
      result.push({
        ...base,
        key: base.format === lashMulti ? base.key + '-base' : base.key,
        role: 'lashBase',
        style: name,
        weight: 1,
      })
    result.push({ ...main, role: 'lashes', style: name, weight: strong ? 6 : soft ? 3 : 4 })
    if (usePair && lowerChance) {
      const lower = allPairs.filter(
        (x) =>
          x.role === 'lowerLashes' &&
          (!x.effect ||
            x.effect === 'Natural' ||
            x.effect === 'Wispy' ||
            suitable.some((s) => s === x.effect)),
      )
      if (lower.length && random() < lowerChance) {
        const accent = lashPick(
          lower,
          'lowerLashes',
          (x) => (x.effect === main.effect ? 0 : 0.06) + (x.c && main.c ? tint(x, main) : 0),
        )
        if (accent) result.push({ ...accent, role: 'lowerLashes', style: name, weight: 1 })
      }
    }
    if (top && main.format !== 'Clear mascara' && name !== 'Natural')
      result.push({
        ...top,
        key: top.format === lashMulti ? top.key + '-top' : top.key,
        role: 'lashTop',
        style: name,
        weight: 1,
      })
  }
  const lip = choose('Lip', 'Lip', 100, (x) => {
    const gloss = x.finish === 'Gloss' || x.format === 'Lip gloss'
    const emphasis =
      name === 'Goth' ? x.lightness * 1.6 : name === 'Y2K' ? (gloss ? -0.4 : 0) : tint(cheek || lid, x)
    const subtle = name === 'Natural' || name === 'Bold'
    return (
      emphasis +
      (subtle ? x.chroma * 0.55 + (x.format === 'Lip balm' ? -0.07 : 0) : 0) +
      (x.format === 'Lip liner' ? 0.4 : 0)
    )
  })
  if (lip && lip.format !== 'Lip liner' && ['Goth', 'Y2K', 'Soft glam'].includes(name))
    layer(lip, 'lipEdge', name === 'Y2K' ? 0.22 : 0.14, 0.24, 0.11)
  // A clear topper adds a step without adding a colour to the preview.
  if (
    lip &&
    ['Lipstick', 'Liquid lipstick', 'Lip tint', 'Lip crayon', ''].includes(lip.format || '') &&
    lip.finish !== 'Gloss'
  ) {
    const playful = ['Y2K', 'Bold', 'Goth'].includes(name)
    const glosses = sources.filter(
      (p) =>
        p.kind === 'Lip' &&
        p.format === 'Lip gloss' &&
        !p.shades.length &&
        (playful || !p.surface || ['Gloss', 'Pearlescent', 'Shimmer'].includes(p.surface)),
    )
    const chance = { Natural: 0, Y2K: 1, Coquette: 0.7, 'Soft glam': 0.4, Bold: 0.35, Goth: 0.2 }[name] || 0
    if (glosses.length && chance && random() < chance) {
      const topper = sample(
        glosses.map((x) => ({
          x,
          cost: name === 'Y2K' && !reflectiveFinishes.includes(x.surface) ? 0.06 : 0,
        })),
        'lipTop',
      )!.x
      completed.push({ ...clearPick(topper), role: 'lipTop', style: name, weight: 1 })
    }
  }
  // Primer sits under the base. Keep a chosen tint, and prefer subtle tints near the base shade.
  const primers = [
    ...available('Face primer'),
    ...sources.filter((p) => p.kind === 'Face primer' && !p.shades.length).map(clearPick),
  ]
  const preferredPrimer = primers.find((x) => prior.some((y) => !y.style && y.key === x.key))
  const primer =
    preferredPrimer ||
    sample(
      primers.map((x) => {
        const tintCost =
          x.c && match && x.purpose !== 'Colour correcting' ? Math.sqrt(shadeGap(x, match)) * 0.45 : 0
        const luminous = ['Illuminating', 'Brightening'].includes(x.purpose || '')
        const effectCost =
          (luminous && ['Goth', 'Natural'].includes(name)) ||
          (x.purpose === 'Mattifying' && ['Coquette', 'Y2K'].includes(name))
            ? 0.09
            : 0
        return { x, cost: tintCost + effectCost }
      }),
      'Face primer',
    )?.x
  if (primer) completed.push({ ...primer, role: 'Face primer', style: name, weight: match ? 2 : 5 })
  // Include clear sprays and colourless powders in the guide only.
  const preferred = {
    Goth: ['Matte', 'Soft-focus'],
    Bold: ['Matte', 'Satin'],
    Natural: ['Natural', 'Satin'],
    Y2K: ['Dewy', 'Radiant'],
    Coquette: ['Radiant', 'Dewy'],
    'Soft glam': ['Soft-focus', 'Satin'],
  }[name]
  const finishesForLook = sources
    .filter((p) => p.kind === settingKind)
    .flatMap<Cost<MakeupSource | Swatch>>((p) => {
      const finishCost = preferred.includes(p.finish)
        ? 0
        : !p.finish
          ? 0.12
          : p.finish === 'Matte' && preferred.includes('Dewy')
            ? 0.16
            : 0.09
      if (!p.shades.length) return [{ x: p, cost: finishCost }]
      return p.shades.map((x) => ({
        x,
        cost: finishCost + (match ? Math.sqrt(shadeGap(oklch(x.c!), match)) * 0.45 : 0),
      }))
    })
  if (styler && !styler.c && result.length) {
    const anchor = result.find((x) => x.role === 'Eyebrow') || result[0]
    anchor.clearBrow = {
      kind: styler.kind,
      c: null,
      format: styler.format,
      finish: styler.surface ?? '',
      key: styler.key,
      name: styler.name,
      detail: [styler.finish && styler.finish + ' hold'].filter(Boolean).join(' · '),
      place: styler.place || '',
      role: 'browStyle',
      style: name,
    }
  }
  const finalStep = sample(finishesForLook, 'setting')
  if (finalStep) {
    const x = finalStep.x
    if (x.c) completed.push({ ...x, role: 'setting', style: name, weight: 3 })
    else if (result.length)
      result[0].clearFinish = {
        kind: x.kind,
        c: null,
        key: x.key,
        name: x.name,
        format: x.format,
        finish: x.finish,
        place: x.place,
      }
  }
  return completed
}
