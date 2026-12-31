import { interiors } from '../../shared/inventory.ts'
import { currentInventory } from '../api/library'
import { useNavigation, currentView, browsesInventory } from '../stores/navigation'
import { isReadOnly } from '../stores/connection'
import { useHistoryMenu } from '../stores/autocomplete'
import { useEditorDraft, editorDraft } from '../stores/editor'
import { useWardrobeDraft } from '../stores/wardrobe'
import { useShades } from '../stores/shades'
import { useFilters } from '../stores/filters'
import { filterKey, wornIn } from './collectionSelectors'
import { kinds } from '../../domain/controls.ts'
import { clearFormat, isClear, browPans } from '../../domain/products'
import { changeKind, propertyFor, syncDetails } from './editorOptions'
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
    inboxId: p && currentInventory().inbox?.includes(p) ? p.uid : '',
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

export function addItem() {
  if (isReadOnly()) return
  edit()
  const nav = useNavigation.getState()
  if (!browsesInventory(currentView(nav))) return
  const fashion = nav.world === 'fashion'
  const { category, brandFilter, placeFilter, seriesFilter } = useFilters.getState()
  const list = currentInventory().items.filter(
    (p) => !p.archivedAt && (p.collection === 'fashion') === fashion,
  )
  function original(field: 'brand' | 'series' | 'place', key: string) {
    return key
      ? (list.find(
          (p) =>
            filterKey(p[field]) === key &&
            (field !== 'series' || !brandFilter || filterKey(p.brand) === brandFilter),
        )?.[field] ?? '')
      : ''
  }
  useEditorDraft.setState({
    brand: original('brand', brandFilter),
    series: fashion ? '' : original('series', seriesFilter),
    place: original('place', placeFilter),
  })
  if (category) changeKind(category)
}

export function continueEntry(variant = true) {
  const d = useEditorDraft.getState()
  if (isReadOnly()) return
  const { seasons } = useWardrobeDraft.getState()
  edit()
  useEditorDraft.setState({
    continued: true,
    brand: d.brand,
    series: d.series,
    place: d.place,
    kind: d.kind,
    itemSize: d.itemSize,
  })
  if (!variant) {
    syncDetails({ format: d.format })
    return
  }
  useWardrobeDraft.setState({ seasons })
  useEditorDraft.setState(variantFields(d))
}

function variantFields(d: ReturnType<typeof editorDraft>) {
  const attributes = { ...d.attributes }
  delete attributes.Temperature
  delete attributes.Intensity
  delete attributes.Hardware
  if (['Gold', 'Silver'].includes(attributes.Decoration)) delete attributes.Decoration
  const format = clearFormat(d.kind, d.format) ? '' : d.format
  const property = propertyFor(d.kind, format)
  const resetDetail = ['Colour payoff', 'Undertone', 'Glow intensity', 'Finish'].includes(property.detail)

  return {
    name: d.name,
    format,
    detail: resetDetail ? '' : d.detail,
    lashPlacement: d.lashPlacement,
    attributes,
    occasions: d.occasions,
    aestheticLevels: d.aestheticLevels,
    materials: d.materials,
    material: d.material,
    volume: d.volume,
    families: d.families,
    topNotes: d.topNotes,
    heartNotes: d.heartNotes,
    baseNotes: d.baseNotes,
  }
}

export function applyProductDetails(p: Product) {
  const d = useEditorDraft.getState()
  if (d.existing || isReadOnly()) return
  const fields = variantFields(editorDraft(p))
  changeKind(p.kind)
  syncDetails({ ...p, format: fields.format })
  const { families } = useEditorDraft.getState()
  useEditorDraft.setState({
    ...fields,
    families,
    series: d.series || p.series || '',
    place: d.place || p.place || '',
    itemSize: d.itemSize || p.size || '',
    name: d.name,
    materials: d.materials.length || d.material ? d.materials : fields.materials,
    material: d.material,
    attributes: { ...fields.attributes, ...d.attributes },
    occasions: d.occasions.length ? d.occasions : fields.occasions,
    aestheticLevels: { ...fields.aestheticLevels, ...d.aestheticLevels },
    volume: d.volume || fields.volume,
    topNotes: d.topNotes || fields.topNotes,
    heartNotes: d.heartNotes || fields.heartNotes,
    baseNotes: d.baseNotes || fields.baseNotes,
    continued: true,
  })
  if (!useWardrobeDraft.getState().seasons.length) useWardrobeDraft.setState({ seasons: wornIn(p) })
}
