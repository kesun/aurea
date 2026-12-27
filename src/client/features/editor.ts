import { interiors } from '../../shared/inventory.ts'
import { currentInventory } from '../api/library'
import { useNavigation } from '../stores/navigation'
import { isReadOnly } from '../stores/connection'
import { useHistoryMenu } from '../stores/autocomplete'
import { useEditorDraft, editorDraft } from '../stores/editor'
import { useWardrobeDraft } from '../stores/wardrobe'
import { useShades } from '../stores/shades'
import { wornIn } from './collectionSelectors'
import { kinds } from './controls'
import { clearFormat, isClear, browPans } from '../../domain/products'
import { propertyFor, syncDetails } from './editorOptions'
import { makeShade } from './sampling'
import type { Product } from './types'

export function edit(p?: Product, j = -1, matches: number[] = [], accessory = false) {
  if (isReadOnly() && !p) return
  const fashion = useNavigation.getState().world === 'fashion'
  useHistoryMenu.setState({ active: null })
  useWardrobeDraft.setState({
    invalid: 0,
    product: p,
    seasons: p ? wornIn(p) : [],
    id: p?.setId ?? '',
    name: p?.setName ?? '',
  })
  const kind = p?.kind ?? (accessory ? 'Hair accessories' : fashion ? 'Tops' : kinds[0])
  useEditorDraft.setState({
    ...editorDraft(p),
    open: true,
    current: p ? currentInventory().items.indexOf(p) : -1,
    styleOpen: accessory,
    kind,
    series: fashion ? '' : (p?.series ?? ''),
    colourless: !!p && isClear(p),
  })
  syncDetails(p)
  const tiers = p ? interiors(p) : []
  const rows =
    p?.collection === 'fashion'
      ? (p.colours ?? []).map((c, i) => makeShade({ c, f: 'Unknown', area: 0.015, ...p.colourSamples?.[i] }))
      : (p?.shades.map((s, i) => makeShade(s, matches.includes(i))) ?? [])
  const tier = p && !tiers.length && p.photos.length ? -1 : tiers[rows[j]?.tier] ? rows[j].tier : 0
  const focus = j >= 0 ? j : rows.findIndex((row) => row.point && row.tier === tier)
  const action = focus < 0 || browPans(kind, useEditorDraft.getState().format) ? 'add' : 'select'
  useShades.setState((s) => ({
    ...useShades.getInitialState(),
    version: s.version + 1,
    rows,
    tiers,
    tier,
    focus,
    action,
  }))
}

export function duplicateItem() {
  const d = useEditorDraft.getState()
  if (!d.existing || isReadOnly()) return
  const { seasons } = useWardrobeDraft.getState()
  const attributes = { ...d.attributes }
  delete attributes.Temperature
  delete attributes.Intensity
  delete attributes.Hardware
  if (['Gold', 'Silver'].includes(attributes.Decoration)) delete attributes.Decoration
  const format = clearFormat(d.kind, d.format) ? '' : d.format
  const property = propertyFor(d.kind, format)
  const resetDetail = ['Colour payoff', 'Undertone', 'Glow intensity', 'Finish'].includes(property.detail)

  edit()
  useWardrobeDraft.setState({ seasons })
  useEditorDraft.setState({
    brand: d.brand,
    name: d.name,
    series: d.series,
    place: d.place,
    kind: d.kind,
    format,
    detail: resetDetail ? '' : d.detail,
    lashPlacement: d.lashPlacement,
    attributes,
    occasions: d.occasions,
    aestheticLevels: d.aestheticLevels,
    itemSize: d.itemSize,
    materials: d.materials,
    material: d.material,
    volume: d.volume,
    families: d.families,
    topNotes: d.topNotes,
    heartNotes: d.heartNotes,
    baseNotes: d.baseNotes,
  })
}
