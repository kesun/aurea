import { currentInventory } from '../api/library'
import { useNavigation } from '../stores/navigation'
import { isReadOnly } from '../stores/connection'
import { useHistoryMenu } from '../stores/autocomplete'
import { useEditorDraft, editorDraft } from '../stores/editor'
import { useWardrobeDraft } from '../stores/wardrobe'
import { useShades } from '../stores/shades'
import { wornIn } from './collectionSelectors'
import { kinds } from './controls'
import { isClear, browPans } from '../../domain/products'
import { syncDetails } from './editorOptions'
import { makeShade } from './sampling'
import type { Product } from './types'

export function edit(p?: Product, j = -1, matches: number[] = [], accessory = false) {
  if (isReadOnly() && !p) return
  const fashion = useNavigation.getState().fashion
  useHistoryMenu.setState({ active: null })
  useWardrobeDraft.setState({
    invalid: 0,
    product: p,
    seasons: p ? wornIn(p) : [],
    id: p?.setId ?? '',
    name: p?.setName ?? '',
  })
  const kind = p?.kind ?? (accessory ? 'Hair accessories' : fashion ? 'Clothing' : kinds[0])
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
  const tiers = p?.openPhoto ? [{ src: p.openPhoto, whiteRef: p.whiteRef }, ...(p.extraPhotos ?? [])] : []
  const rows = p?.shades.map((s, i) => makeShade(s, matches.includes(i))) ?? []
  const tier = tiers[rows[j]?.tier] ? rows[j].tier : 0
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
