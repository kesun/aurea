import { test } from 'vitest'
import assert from 'node:assert/strict'
import { aesthetics } from '../../src/domain/makeupGuide'
import { createCombo } from '../../src/engines/routine'
import { selectMakeupShades } from '../../src/engines/makeup'
import { scentScore, scentStyles, pairScent as pair } from '../../src/engines/fragrance'
import {
  falseLashes,
  lashCurl,
  lashTop,
  lashMulti,
  settingKind,
  scentFamilies,
  usesPans,
} from '../../src/domain/products'
import { playSources as sourcesFor } from '../../src/client/features/playground'
import { specs, kinds } from '../../src/client/features/controls'
import { guideFor } from '../../src/client/features/instructions'
import { choiceGroups, refreshSources } from '../../src/client/features/choices'
import { useLook } from '../../src/client/stores/look'
import { cardLabels } from '../../src/client/features/cards'
import { togglePick, changeLook } from '../../src/client/features/look'
import { resizePair, amount } from '../../src/client/features/coverage'
const pairScent = (items, ...args) =>
  pair(
    items.map((p, i) => ({ ...p, photos: [], uid: String(i) })),
    ...args,
  )
function fixtureIDs(items) {
  return items.map((p, i) => ({
    ...p,
    photos: [],
    colourless: !p.shades.length,
    uid: String(i),
    shades: p.shades.map((s, j) => ({ ...s, uid: String(j) })),
  }))
}
const playSources = (items) => sourcesFor(fixtureIDs(items))
const demo = [
  ['Muse', 'Rosewood', 0, 'f3cfb2 d99085 a66560 723a49 c08d76 eab3a3 97555a 542d39'],
  ['Petite', 'Peach Veil', 1, 'e58571'],
  ['Maison Elle', 'Fig Jam', 2, '913a51'],
  ['Forma', 'Olive Dusk', 0, 'ead7ad b5a564 797844 424530 dba777 936c3b 745346 423431'],
  ['Velour', 'Tea Rose', 2, 'ba6863'],
  ['Muse', 'Moonstone', 0, 'e8dcdf c4a9bd 927797 443349 dec6af af8582 725a69 39323e'],
  ['Forma', 'Berry Cloud', 1, 'b95370'],
  ['Petite', 'Honey Glow', 0, 'fbd4ad e7ae64 ab633e 693831'],
].map(([brand, name, k, c], i) => ({
  brand,
  name,
  kind: kinds[k],
  place: 'Drawer ' + ((i % 3) + 1),
  shades: c.split(' ').map((v, j) => ({
    c: '#' + v,
    n: k ? 'Shade 1' : 'Row ' + (1 + Math.floor(j / 4)) + ' · ' + ((j % 4) + 1),
    f: k === 2 ? 'Satin' : j % 3 === 1 ? 'Shimmer' : 'Matte',
  })),
}))
test('six styles, category counts, weights, undo and sparse inventory', () => {
  const combos = (() => {
    const sources = playSources([
      ...demo,
      { ...demo[0], kind: 'Fragrances', shades: [] },
      ...['Contour', 'Highlighter/Illuminator', 'Eyebrow', 'Foundation', 'Eyeliner'].map((kind) => ({
        ...demo[1],
        kind,
        shades: [{ c: kind === 'Foundation' ? '#edcbaa' : '#805f48', f: 'Matte' }],
      })),
    ])
    return aesthetics.map((_, i) => selectMakeupShades(sources, i, [], () => 0.5))
  })()
  for (const combo of combos) {
    assert.equal(new Set(combo.map((x) => x.key)).size, combo.length)
    for (const k of ['Foundation', 'Contour', 'Highlighter/Illuminator', 'Eyebrow', 'Eyeliner', 'Lip'])
      assert.equal(combo.filter((x) => x.kind === k).length, 1)
    assert([1, 2].includes(combo.filter((x) => x.kind === 'Blush').length))
    assert(!combo.some((x) => x.kind === 'Fragrances'))
    assert(
      combo
        .filter((x) => x.kind === 'Eyeshadow' && x.role !== 'wash')
        .every((x) => x.weight < combo.find((y) => y.role === 'wash').weight),
    )
  }
  assert.equal(createCombo([], 0).length, 0)
  assert.equal(createCombo(playSources([{ ...demo[0], shades: demo[0].shades.slice(0, 1) }]), 0).length, 1)
  assert.deepEqual(
    Array.from(combos, (x) => x[0].style),
    ['Goth', 'Y2K', 'Bold', 'Natural', 'Soft glam', 'Coquette'],
  )
  const lids = combos.map((xs) => xs.find((x) => x.role === 'wash'))
  assert(lids[0].lightness < lids[1].lightness)
  assert(lids[1].shine)
  assert(lids[2].chroma > lids[3].chroma)
  assert.equal(combos[3].filter((x) => x.kind === 'Eyeshadow').length, 2)
  const reroll = selectMakeupShades(playSources(demo), 0, [], () => 0.5)
  const firstRoll = reroll
  assert.notEqual(selectMakeupShades(playSources(demo), 0, firstRoll, () => 0.5)[0].key, reroll[0].key)

  changeLook(combos[0])
  changeLook(combos[1])
  changeLook(useLook.getState().previousLook, true)
  assert.deepEqual(useLook.getState().look, combos[0])
  assert.equal(useLook.getState().previousLook, null)
})
test('layering, placement, and variable shadow counts', () => {
  const layered = (() => {
    const sources = playSources(
      Object.entries({
        Eyebrow: ['#806d60', '#665348'],
        Contour: ['#947967', '#785e50'],
        Blush: ['#f4a8ac', '#cf8388'],
        Eyeshadow: ['#fff3e1', '#e1ceb5', '#b5957e', '#806059', '#563633', '#342324'],
      }).map(([kind, colours]) => ({ ...demo[0], kind, shades: colours.map((c) => ({ c, f: 'Matte' })) })),
    )
    return aesthetics.map((theme, i) => [0, 0.99].map((r) => selectMakeupShades(sources, i, [], () => r)))
  })()
  for (const [i, rolls] of layered.entries()) {
    for (const combo of rolls) {
      assert.equal(new Set(combo.map((x) => x.key)).size, combo.length)
      assert(combo.every((x) => x.weight >= 1))
      for (const [kind, role] of [
        ['Eyebrow', 'tail'],
        ['Contour', 'hollow'],
        ['Blush', 'pop'],
      ]) {
        const xs = combo.filter((x) => x.kind === kind)
        if (kind === 'Contour' && [1, 3, 5].includes(i)) {
          assert.equal(xs.length, 1)
          continue
        }
        assert.equal(xs.length, 2, kind + ' ' + i)
        assert.equal(xs[1].role, role)
        assert(xs[0].lightness > xs[1].lightness)
        assert(xs[0].weight > xs[1].weight)
      }
      const shadows = combo.filter((x) => x.kind === 'Eyeshadow')
      assert(shadows.length >= 1 && shadows.length <= [6, 5, 7, 3, 6, 5][i])
      assert(Math.abs(shadows.reduce((n, x) => n + x.weight, 0) - [90, 91, 90, 91, 91, 91][i]) < 0.001)
    }
  }
  assert.deepEqual(
    Array.from(layered[3], (xs) => xs.filter((x) => x.kind === 'Eyeshadow').length),
    [1, 3],
  )

  const titles = guideFor(layered[4][1], []).cards.map((c) => c.title)
  for (const title of ['Brow tail', 'Contour depth', 'Blush accent']) assert(titles.includes(title))
})
test('unique shadow placements', () => {
  const richLooks = (() => {
    const shades = [
      '#18111c',
      '#362237',
      '#543343',
      '#705566',
      '#906b76',
      '#ae938a',
      '#cab5a9',
      '#e1cfc4',
      '#fff4ef',
      '#aa2277',
      '#294acd',
      '#7d51cb',
      '#eeaece',
      '#e6e5fc',
      '#fff9d1',
    ].map((c, i) => ({ c, f: i >= 12 ? 'Shimmer' : 'Matte' }))
    const sources = playSources([{ ...demo[0], shades }])
    return aesthetics.map((_, i) => selectMakeupShades(sources, i, [], () => 0.999))
  })()
  assert.deepEqual(
    Array.from(richLooks, (x) => x.length),
    [6, 5, 7, 3, 6, 5],
  )
  for (const shades of richLooks) {
    assert.equal(new Set(shades.map((x) => x.role)).size, shades.length)
    assert.equal(new Set(shades.map((x) => x.c)).size, shades.length)
  }
})
test('same-palette brow pairs, depth and undertones', () => {
  const browTest = (() => {
    const product = (colours, kind = 'Eyebrow') => ({
      ...demo[0],
      kind,
      format: 'Palette',
      shades: colours.map((c) => ({ c, f: 'Matte' })),
    })
    const pair = (sources, style) =>
      selectMakeupShades(playSources(sources), style, [], () => 0.999).filter((x) => x.kind === 'Eyebrow')
    const split = [product(['#342322', '#bf9f88']), product(['#684938', '#eee8df'])]
    const tonal = product(['#362a28', '#584645', '#836860', '#a48c80', '#bba79b'])
    const warmCool = product(['#917665', '#73574a', '#867586', '#675767'])
    return {
      pairs: aesthetics.map((_, i) => pair(split, i)),
      dark: pair([tonal], 0),
      soft: pair([tonal], 5),
      warm: pair([warmCool, product(['#dd9955'], 'Eyeshadow')], 4),
      cool: pair([warmCool, product(['#aa77de'], 'Eyeshadow')], 4),
      single: pair([product(['#765644'])], 3),
    }
  })()
  for (const pair of browTest.pairs) {
    assert.equal(pair.length, 2)
    assert.equal(pair[0].productKey, pair[1].productKey)
    assert.notEqual(pair[0].c, pair[1].c)
    assert(pair[0].lightness > pair[1].lightness)
    assert.equal(pair[0].weight + pair[1].weight, pair[0].style === 'Goth' ? 7 : 5)
  }
  assert(browTest.dark[0].lightness < browTest.soft[0].lightness)
  assert.notEqual(browTest.warm[0].c, browTest.cool[0].c)
  assert.equal(browTest.single.length, 1)
})
test('rerolls preserve foundation and avoid repeated brows', () => {
  const sampling = (() => {
    const make = (kind, brand, colours, format = 'Palette') => ({
      kind,
      brand,
      format,
      shades: colours.map((c) => ({ c, f: 'Matte' })),
    })
    const palette = make('Eyebrow', 'Brow', ['#896454', '#674536'])
    const list = playSources([
      palette,
      palette,
      ...Array.from({ length: 20 }, (_, i) => make('Blush', 'Brand ' + i, ['#db8789'])),
      make('Foundation', 'Base', ['#dfbbaa']),
      make('Foundation', 'Other base', ['#eddccd']),
      make('Contour', 'Sculpt', ['#a27d67', '#ae8b77', '#fffafa']),
      make(settingKind, 'Mist', [], 'Setting spray'),
    ])
    let seed = 42,
      prior = [],
      repeats = 0
    const brands = new Set(),
      contours = new Set()
    for (let i = 0; i < 200; i++) {
      const next = selectMakeupShades(
        list,
        3,
        prior,
        () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296,
      )
      const brow = next.filter((x) => x.kind === 'Eyebrow')
      if (brow.length !== 2 || brow[0].productKey !== brow[1].productKey) throw Error('Mixed brow palettes')
      if (prior.some((x) => x.key === brow[0].key)) repeats++
      brands.add(next.find((x) => x.kind === 'Blush').name)
      contours.add(next.find((x) => x.kind === 'Contour').c)
      if (!next[0].clearFinish || next.some((x) => x.kind === settingKind))
        throw Error('Clear setting spray needs guide only')
      if (next.find((x) => x.kind === 'Foundation').c !== '#dfbbaa') throw Error('Foundation changed')
      prior = next
    }
    return [brands.size, contours.size, repeats]
  })()
  assert.equal(sampling[0], 20)
  assert.equal(sampling[1], 2)
  assert(sampling[2] < 25)
})
test('brow definition and gels', () => {
  const browRoutine = (() => {
    const make = (format, ...colours) => ({
      kind: 'Eyebrow',
      brand: 'Studio',
      format,
      detail: 'Light',
      shades: colours.map((c) => ({ c, f: 'Matte' })),
    })
    const pencil = make('Pencil', '#856452'),
      powder = make('Powder palette', '#987869', '#725445')
    const gel = make('Tinted gel', '#826655'),
      clear = make('Clear gel')
    const roll = (ps, i = 4, r = 0.35) => createCombo(playSources(ps), i, [], () => r)
    return {
      pencil: roll([pencil, gel]),
      powder: roll([powder, gel]),
      clear: roll([pencil, clear]),
      dark: roll([pencil, make('Tinted gel', '#231006')], 5),
      cool: roll([pencil, make('Brow mascara', '#596ba8')]),
      solo: roll([powder, gel], 3, 0.01),
      skip: roll([pencil, gel], 2, 0.99),
    }
  })()
  for (const key of ['powder', 'pencil']) {
    const xs = browRoutine[key]
    assert.equal(xs.length, key === 'pencil' ? 2 : 3)
    assert.equal(xs.at(-1).role, 'browStyle')
    assert.equal(
      xs.reduce((n, x) => n + x.weight, 0),
      5,
    )
  }
  for (const key of ['dark', 'cool', 'skip', 'clear']) assert.equal(browRoutine[key].length, 1)
  assert.equal(browRoutine.solo.length, 1)
  assert.equal(browRoutine.solo[0].role, 'browStyle')
})
test('palette and finish fallbacks', () => {
  const paletteCases = (() => {
    function roll(kind, finish, deep, format = 'Palette') {
      const blush = kind === 'Blush'
      if (kind === 'Eyebrow') format = 'Powder palette'
      const a = {
        kind,
        name: 'A',
        format: kind === 'Eyebrow' ? 'Powder palette' : 'Palette',
        shades: [
          { c: blush ? '#b99785' : '#987864', f: 'Matte' },
          { c: deep || (blush ? '#966f61' : '#785a4a'), f: finish },
        ],
      }
      const b = { kind, name: 'B', format, shades: [{ c: blush ? '#977062' : '#775949', f: 'Matte' }] }
      if (!blush) b.shades.push({ c: '#fefaff', f: 'Matte' })
      return createCombo(playSources([a, b]), 3, [], () => 0.999)
        .slice(0, 2)
        .map((x) => x.name)
        .join('')
    }
    return ['Eyeshadow', 'Blush', 'Eyebrow']
      .map((kind) => [roll(kind, 'Matte'), roll(kind, 'Shimmer'), roll(kind, 'Matte', '#251218')])
      .concat([[roll('Blush', 'Matte', null, 'Cream')]])
  })()
  assert.deepEqual(JSON.parse(JSON.stringify(paletteCases)), [
    ['AA', 'AB', 'AB'],
    ['AA', 'AB', 'AB'],
    ['AA', 'AB', 'AB'],
    ['AB'],
  ])
})
test('one palette per category and mixed singles', () => {
  const product = (kind, format, ...colours) => ({
    kind,
    format,
    name: colours.join(' '),
    shades: colours.map((c, i) => ({ c, f: i === 3 ? 'Shimmer' : 'Matte' })),
  })
  const singles = ['#f0ccbb', '#bc8977', '#773d2a', '#392322'].map((c) => product('Eyeshadow', 'Cream', c))
  const fixture = [...singles]
  for (const [kind, format] of [
    ['Eyeshadow', 'Palette'],
    ['Blush', 'Palette'],
    ['Contour', 'Palette'],
    ['Eyebrow', 'Powder palette'],
    ['Aegyo sal', 'Palette'],
  ]) {
    fixture.push(
      product(kind, format, '#f2decb', '#cb9586', '#533c2e', '#f4e7d7'),
      product(kind, format, '#af7966', '#915e59', '#503224'),
      product(kind, 'Cream', '#a88174'),
    )
  }
  fixture.push(product('Eyebrow', 'Tinted gel', '#654c42'), product('Eyeliner', 'Gel liner', '#ffe9cc'))
  const rows = playSources(fixture)
  let seed = 7
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const style of aesthetics.keys()) {
    for (let n = 0; n < 25; n++) {
      const combo = createCombo(rows, style, [], rng, true)
      for (const p of rows.filter((p) => p.shades.length > 1)) {
        const first = combo.find((x) => x.productKey === p.key)
        if (first && combo.some((x) => x.kind === first.kind && x.c && x.productKey !== p.key))
          throw Error('Mixed palette ' + first.kind)
      }
    }
    if (
      !Array.from({ length: 12 }, () => createCombo(playSources(singles), style, [], rng, true)).some(
        (combo) => combo.length >= 2,
      )
    )
      throw Error('Singles should mix')
  }
})
test('fragrance pairings and empty bottles', () => {
  const bottle = (name, detail, baseNotes = '') => ({
    kind: 'Fragrances',
    name,
    detail,
    baseNotes,
    place: 'Vanity',
    shades: [],
  })
  const scents = [
    bottle('Night', 'Amber', 'Incense'),
    bottle('Pop', 'Fruity', 'Lychee'),
    bottle('Fire', 'Spicy', 'Pepper'),
    bottle('Herb', 'Green', 'Mint'),
    bottle('Silk', 'Musky', 'Iris'),
    bottle('Bloom', 'Floral', 'Peony'),
  ]
  for (const [i, a] of aesthetics.entries()) {
    if (pairScent(scents, a.name).name !== scents[i].name) throw Error('Unexpected fragrance for ' + a.name)
  }
  if (pairScent([{ ...scents[0], remaining: '0' }], 'Goth')) throw Error('Empty bottle')
})
test('Flower Knows scent families', () => {
  const perfume = (detail) => ({ kind: 'Fragrances', name: detail, detail, shades: [] })
  for (const [style, families] of [
    ['Natural', 'Citrus, Tea'],
    ['Coquette', 'Floral, Fruity, Honey'],
    ['Soft glam', 'Sweet, Milky, Floral'],
    ['Y2K', 'Caramel, Vanilla'],
  ]) {
    const p = perfume(families)
    if (scentFamilies(p).some((f) => !specs.Fragrances.values.includes(f)))
      throw Error('Missing scent family')
    if (pairScent([perfume('Other'), p], style).name !== families) throw Error('Missing scent pairing')
  }
})
test('style blends, medicinal herbs and Goth rotation', () => {
  const bottle = (name, detail, baseNotes = '') => ({ kind: 'Fragrances', name, detail, baseNotes })
  const trio = [
    bottle('Herbal', 'Aromatic, Woody'),
    bottle('Warm', 'Amber, Woody'),
    bottle('Flowers', 'Floral, Woody'),
  ]
  const goth = pairScent(trio, 'Goth', '', () => 0)
  if (goth.name !== 'Herbal' || pairScent(trio, 'Goth', goth.key).name !== 'Warm')
    throw Error('Goth rotation')
  const medicinal = { ...trio[0], baseNotes: 'Medicinal herbs' }
  if (scentScore(medicinal, scentStyles.Goth) <= scentScore(trio[1], scentStyles.Goth))
    throw Error('Medicinal woods')
  for (const [style, blend] of [
    ['Goth', 'Woody, Aromatic'],
    ['Natural', 'Green, Tea'],
    ['Coquette', 'Floral, Honey'],
    ['Bold', 'Spicy, Woody'],
    ['Y2K', 'Fruity, Sweet'],
    ['Soft glam', 'Woody, Floral'],
  ]) {
    const profile = scentStyles[style]
    if (scentScore(bottle('', blend), profile) <= scentScore(bottle('', blend.split(',')[0]), profile))
      throw Error(style)
  }
})
test('false eyelashes replace mascara and its seal while keeping the lash base', () => {
  const mascara = (format) => ({ kind: 'Mascara', format, shades: [] })
  const pair = (detail) => ({ kind: falseLashes, format: 'Strip lashes', detail, shades: [] })
  const items = [mascara(lashCurl), mascara('Regular mascara'), mascara(lashTop), pair('Dramatic')]
  const sources = playSources(items)
  const roll = (name, r = 0.5, pool = sources) =>
    createCombo(
      pool,
      aesthetics.findIndex((a) => a.name === name),
      [],
      () => r,
    )
  const bold = roll('Bold')
  assert.deepEqual(
    bold.map((x) => x.format),
    [lashCurl, 'Strip lashes'],
  )
  assert.equal(roll('Natural', 0).at(-1).format, 'Regular mascara')
  assert.deepEqual(
    roll('Bold', 0.99).map((x) => x.role),
    ['lashBase', 'lashes', 'lashTop'],
  )
  const cards = guideFor(bold, sources).cards
  assert.equal(cards[1].title, 'False eyelashes · Upper')
  const lower = { ...pair('Wispy'), lashPlacement: 'Lower' }
  const pool = playSources([mascara(lashCurl), pair('Doll-eye'), lower])
  const both = roll('Coquette', 0.1, pool)
  assert.deepEqual(
    both.map((x) => x.role),
    ['lashBase', 'lashes', 'lowerLashes'],
  )
  assert.deepEqual(
    guideFor(both, pool).cards.map((x) => x.title),
    ['Lash base', 'False eyelashes · Upper', 'False eyelashes · Lower'],
  )
  assert.deepEqual(
    roll('Coquette', 0.95, pool).map((x) => x.role),
    ['lashBase', 'lashes'],
  )
  assert.deepEqual(roll('Coquette', 0.1, playSources([lower])), [])
  assert.equal(roll('Coquette', 0.1, playSources([lower, mascara('Regular mascara')]))[0].kind, 'Mascara')
  assert.equal(roll('Natural', 0.01, playSources([pair('Natural'), lower])).length, 1)
  assert.equal(
    roll('Coquette', 0.01, playSources([pair('Natural'), { ...lower, detail: 'Dramatic' }])).length,
    1,
  )
  changeLook(both)
  togglePick(pool[1].shades[0])
  assert.deepEqual(
    useLook.getState().look.map((x) => x.role),
    ['lashBase'],
  )
  assert.equal(togglePick(pool[2].shades[0]), false)
  assert(!cards.some((c) => c.text.includes('mascara')))
  const natural = roll('Natural', 0.9, playSources([mascara(lashCurl), pair('Natural')]))
  assert.deepEqual(
    natural.map((x) => x.role),
    ['lashBase', 'lashes'],
  )
  for (const { name } of aesthetics) {
    const pairs = specs[falseLashes].values.map((style) => ({
      ...pair(style),
      shades: [{ c: '#312222', f: 'Matte' }],
    }))
    assert.equal(roll(name, 0.5, playSources(pairs))[0].kind, falseLashes)
  }
  const unavailable = playSources([
    { ...pair('Dramatic'), setAside: true },
    { ...pair('Dramatic'), archivedAt: '2026-01-01' },
  ])
  assert.equal(unavailable.length, 0)
  changeLook(roll('Bold', 0.99))
  togglePick(sources[3].shades[0])
  assert.deepEqual(
    useLook.getState().look.map((x) => x.format),
    [lashCurl, 'Strip lashes'],
  )
  togglePick(sources[1].shades[0])
  assert.deepEqual(
    useLook.getState().look.map((x) => x.format),
    [lashCurl, 'Regular mascara'],
  )
})

test('mascara ordering and multi-use products', () => {
  const lashTest = (() => {
    const make = (format, c, detail = '') => ({
      kind: 'Mascara',
      brand: 'Studio',
      format,
      detail,
      shades: c ? [{ c, f: 'Matte' }] : [],
    })
    const base = make(lashCurl, null, 'Curl hold'),
      main = make('Regular mascara', '#211411', 'Volumising'),
      top = make(lashTop, null, 'Waterproofing')
    const roll = (ps) => createCombo(playSources(ps), 0, [], () => 0.5)
    const items = [base, main, top, make(lashMulti, '#211411')]
    refreshSources(fixtureIDs(items), 1)
    useLook.setState({ playKind: 'Mascara', look: [] })
    const picks = choiceGroups(useLook.getState()).flatMap((g) => g.pans)
    for (const i of [2, 1, 0]) togglePick(picks[i])
    assert.deepEqual(
      useLook.getState().look.map((x) => x.role),
      ['lashBase', 'lashes', 'lashTop'],
    )
    togglePick(picks[3])
    togglePick(picks[5])
    assert.equal(useLook.getState().look.filter((x) => x.format === lashMulti).length, 1)
    return {
      routine: roll([base, main, top]),
      noMain: roll([base, top]),
      tubing: roll([base, make('Tubing mascara', '#241414'), top]),
      multi: roll([items[3]]),
      waterproof: roll([make('Waterproof mascara', '#241414'), top]),
    }
  })()
  assert.deepEqual(
    Array.from(lashTest.routine, (x) => x.role),
    ['lashBase', 'lashes', 'lashTop'],
  )
  assert.equal(lashTest.noMain.length, 0)
  assert.equal(lashTest.multi.length, 1)
  assert.equal(lashTest.tubing.length, 2)
  assert.equal(lashTest.waterproof.length, 1)
})
test('Aegyo sal palettes and shared gel liners', () => {
  const underEye = (() => {
    const palette = {
      brand: 'Eye',
      kind: 'Aegyo sal',
      format: 'Palette',
      detail: 'Highlight & shadow',
      shades: [
        { n: 'Pan 1', c: '#917767', f: 'Matte' },
        { n: 'Pan 2', c: '#f3d9ca', f: 'Matte' },
        { n: 'Pan 3', c: '#ffe7df', f: 'Shimmer' },
      ],
    }
    const liner = (c) => ({
      brand: 'Gel',
      kind: 'Eyeliner',
      format: 'Gel liner',
      shades: [{ c, f: 'Matte' }],
    })
    const roll = (products, style) => selectMakeupShades(playSources(products), style, [], () => 0.5)
    const items = [palette, liner('#fff3df'), liner('#281217')]
    refreshSources(fixtureIDs(items), 1)
    useLook.setState({ playKind: 'Aegyo sal' })
    const pickOptions = choiceGroups(useLook.getState()).flatMap((g) => g.pans)
    const full = roll([palette], 5)
    changeLook(full)
    return { full, natural: roll([palette], 3), liners: roll(items.slice(1), 4), options: pickOptions.length }
  })()
  assert.equal(underEye.options, 4)
  assert.equal(underEye.full.length, 3)
  assert.equal(underEye.natural.length, 2)
  assert.equal(underEye.liners.find((x) => x.kind === 'Aegyo sal').c, '#fff3df')
  assert.equal(underEye.liners.find((x) => x.kind === 'Eyeliner').c, '#281217')
  assert.equal(new Set(underEye.liners.map((x) => x.key)).size, 2)
  assert(usesPans('Aegyo sal', 'Palette') && !usesPans('Aegyo sal', 'Gel liner'))
})
test('open-eye placement across all six styles', () => {
  for (const [i, theme] of aesthetics.entries()) {
    const eyes = playSources([demo[0]])[0].shades
    const roles = ['wash', 'crease', 'transition', 'depth', 'gleam', 'Eyeliner']
    const picks = roles.map((role, j) => ({
      ...eyes[j],
      role,
      style: theme.name,
      kind: role === 'Eyeliner' ? 'Eyeliner' : 'Eyeshadow',
      lightness: j ? 0.4 : 0.6,
    }))
    const { notes, cards } = guideFor(picks, [])
    const guide = [...notes, ...cards.flatMap((c) => [c.title, c.text])].join(' ')
    if (
      /crease|socket|mobile lid/i.test(guide) ||
      !guide.includes('Outer blend') ||
      !guide.includes('brows relaxed')
    )
      throw Error(theme.name)
  }
})
function fullCollection() {
  const shades = {
    Eyeshadow: '#a37569',
    Blush: '#c97881',
    Lip: '#b24455',
    'Highlighter/Illuminator': '#ffeeca',
    Contour: '#e8b889',
    Eyebrow: '#604436',
    Mascara: '#231817',
    'Aegyo sal': '#fff4ea',
    Eyeliner: '#321921',
    Concealer: '#e3aa78',
    'Face primer': '#efd2bf',
    Foundation: '#e3aa78',
    [settingKind]: null,
  }
  if (kinds.some((k) => !(k in shades) && !['Fragrances', 'Other', falseLashes].includes(k)))
    throw Error('Update Surprise me category coverage')
  const fixture = Object.entries(shades).map(([kind, c]) => ({
    kind,
    name: 'Test ' + kind,
    format: kind === settingKind ? 'Setting spray' : specs[kind].forms[0],
    shades: c ? [{ c, f: 'Matte' }] : [],
  }))
  fixture.find((x) => x.kind === 'Eyebrow').format = 'Pencil'
  fixture.find((x) => x.kind === 'Mascara').format = 'Regular mascara'
  fixture.find((x) => x.kind === 'Aegyo sal').format = 'Palette'
  return { fixture, shades }
}

test('routine frequency follows the aesthetic and keeps optional finishes attached', () => {
  const rows = playSources(fullCollection().fixture)
  let seed = 123
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const counts = {}
  for (const [i, theme] of aesthetics.entries()) {
    const totals = (counts[theme.name] = {})
    for (let n = 0; n < 400; n++) {
      const look = createCombo(rows, i, [], random)
      const groups = new Set(look.map((x) => x.kind))
      assert.ok(groups.size)
      if (look[0].clearFinish) groups.add(settingKind)
      for (const k of groups) totals[k] = (totals[k] || 0) + 1
      assert.ok(guideFor(look, rows).cards.length)
    }
  }
  assert.ok(counts.Natural.Eyeliner < 90 && counts.Goth.Eyeliner > 350)
  assert.ok(counts.Coquette.Blush > 350 && counts.Goth.Blush < 150)
  assert.ok(counts.Natural.Foundation < 130 && counts['Soft glam'].Foundation > 260)
  assert.ok(counts.Natural[settingKind] < 90 && counts.Bold[settingKind] > 160)
  assert.ok(counts.Coquette['Aegyo sal'] > 170 && counts.Natural['Aegyo sal'] < 80)
  assert.equal(createCombo(rows, 3, [], () => 0.999)[0].kind, 'Blush')
})

test('all application steps include their products and conditional instructions', () => {
  const { fixture, shades } = fullCollection()
  for (const i of aesthetics.keys()) {
    const playRows = playSources(fixture)
    const look = createCombo(playRows, i, [], () => 0)
    const text = guideFor(look, playRows)
      .cards.map((c) => c.x.name + ' ' + c.text)
      .join(' ')
    if (text.indexOf('Test Face primer') > text.indexOf('Test Foundation'))
      throw Error('Primer must come first')
    for (const kind in shades)
      if (!text.includes('Test ' + kind)) throw Error('Missing ' + kind + ' in ' + aesthetics[i].name)
    if (!text.includes('Test it on your cheek') || !text.includes('Mist lightly'))
      throw Error('Missing conditional contour or spray')
  }
  const clear = {
    kind: 'Face primer',
    format: 'Gel',
    detail: 'Gripping',
    name: 'Clear grip',
    colourless: true,
    shades: [],
  }
  const picks = createCombo(playSources([clear]), 0)
  if (picks.length !== 1 || picks[0].c !== null || picks[0].role !== 'Face primer')
    throw Error('Clear primer')
  assert(guideFor(picks, []).cards[0].text.includes('tacky'))
})
test('set aside excludes only the matching copy from look and undo', () => {
  const twin = { kind: 'Lip', name: 'Twin', format: 'Lipstick', shades: [{ c: '#aa4455', f: 'Satin' }] }
  const items = [
    { ...twin },
    { ...twin },
    { kind: 'Face primer', name: 'New gel', colourless: true, shades: [] },
  ]
  const all = playSources(items)
  const look = all.slice(0, 2).map((p) => p.shades[0])
  const previousLook = [...look]
  items[0].setAside = items[2].setAside = true
  useLook.setState({ look, previousLook })
  refreshSources(fixtureIDs(items), 1)
  const { playRows } = useLook.getState()
  if (playRows.length !== 1 || playRows[0].key !== all[1].key) throw Error('Wrong twin excluded')
  for (const picks of [useLook.getState().look, useLook.getState().previousLook, createCombo(playRows, 0)]) {
    if (picks.length !== 1 || picks[0].key !== all[1].shades[0].key) throw Error('Set aside item returned')
  }
  if (!cardLabels(items[0]).caption.includes('Set aside')) throw Error('Missing status')
  items[0].setAside = false
  if (playSources(items).length !== 2) throw Error('Re-enable failed')
})
test('resizing conserves weight without changing the original picks', () => {
  const picks = playSources(demo)[0].shades.slice(0, 3)
  assert.deepEqual(resizePair(picks, 0, 1, 100, 100, 50).map(amount), [45, 15, 30])
  assert.deepEqual(picks.map(amount), [30, 30, 30])
})

test('saved aesthetics and occasions guide comparable shades without overriding shade suitability', () => {
  const eye = { ...demo[0], kind: 'Eyeshadow', shades: [{ c: '#885566', n: 'Rose', f: 'Matte' }] }
  const index = aesthetics.findIndex((a) => a.name === 'Natural')
  const draw = (a, b, occasion = '') => {
    const sources = playSources([
      { ...eye, ...a },
      { ...eye, ...b },
    ])
    return Array.from(
      { length: 100 },
      (_, i) =>
        createCombo(sources, index, [], () => (i + 0.5) / 100, false, undefined, occasion)[0].productKey,
    ).filter((key) => key === '0').length
  }
  const strong = { aesthetics: ['Minimalist'] }
  const weak = { ...strong, aestheticWeights: { Minimalist: 0.15 } }
  assert.equal(draw({}, {}), 50)
  assert.ok(draw(strong, weak) > 65)
  assert.ok(draw({ occasions: ['Work'] }, { occasions: ['Party'] }, 'Work') > 70)
  assert.ok(
    draw(
      { attributes: { 'Visual prominence': 'Statement' } },
      { attributes: { 'Visual prominence': 'Subtle' } },
    ) < 40,
  )
  assert.equal(draw({ ...strong, shades: [{ c: '#ff00ee', n: 'Pink', f: 'Glitter' }] }, {}), 0)
})
