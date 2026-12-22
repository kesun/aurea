import { useEditing, type AtelierEditor } from '../stores/navigation'
import { useAtelier, updateCanvas } from '../stores/atelier'
import { useLook, makeupEditor } from '../stores/look'
import { outfitEditor } from '../stores/outfit'
import type { LookPick, Product } from './types'
import { currentScent } from './preparation'

export function closeEditor() {
  useEditing.setState({ section: null })
}
export function edit(section: AtelierEditor) {
  const { look } = useAtelier.getState()
  if (section === 'makeup') {
    const { playRows, photos, playKind } = useLook.getState()
    makeupEditor.setState({
      ...makeupEditor.getInitialState(),
      playRows,
      photos,
      playKind,
      look: look.makeup,
    })
  }
  if (section === 'outfit') outfitEditor.setState({ draft: look.outfit, previous: null, message: '' })
  useEditing.setState({ section })
}

export function applyBeauty(picks: LookPick[], items: Product[]) {
  const { locks } = useAtelier.getState().look
  const scent = currentScent(picks, items)
  updateCanvas({
    makeup: picks.map((x) => ({ ...x, scentKey: undefined })),
    ...(!locks.includes('fragrance') && scent ? { fragrance: scent.key } : {}),
  })
}
export function applyEditor(items: Product[]) {
  const { section } = useEditing.getState()
  if (section === 'makeup') applyBeauty(makeupEditor.getState().look, items)
  else if (section === 'outfit') updateCanvas({ outfit: outfitEditor.getState().draft })
  closeEditor()
}
