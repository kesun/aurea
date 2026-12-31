import { create } from 'zustand'
import { useEditorDraft } from '../stores/editor'
import { useShades } from '../stores/shades'
import { useWardrobeDraft } from '../stores/wardrobe'
import { useNavigation } from '../stores/navigation'
import { currentInventory } from '../api/library'
import { isReadOnly } from '../stores/connection'
import { continueEntry, edit } from './editor'
import { attachPhoto } from './photos'

type Draft = ReturnType<typeof useEditorDraft.getState>
type Batch = NonNullable<Draft['batch']>
type Paused = {
  draft: Draft
  shades: ReturnType<typeof useShades.getState>
  wardrobe: ReturnType<typeof useWardrobeDraft.getState>
}
export const usePausedImports = create<Partial<Record<'fashion' | 'beauty', Paused>>>(() => ({}))
function collection() {
  return useNavigation.getState().world === 'fashion' ? 'fashion' : 'beauty'
}

export function pauseBatch() {
  const draft = useEditorDraft.getState()
  if (!draft.batch) return
  const shades = useShades.getState()
  usePausedImports.setState({
    [collection()]: {
      draft,
      shades: { ...shades, uploading: false, choosing: false },
      wardrobe: useWardrobeDraft.getState(),
    },
  })
}
export function resumeBatch() {
  const saved = usePausedImports.getState()[collection()]
  if (!saved || isReadOnly()) return
  edit()
  usePausedImports.setState({ [collection()]: undefined })
  useEditorDraft.setState(saved.draft)
  const { wardrobe } = saved
  const set = currentInventory().items.find((p) => p.collection === 'fashion' && p.setId === wardrobe.id)
  if (
    wardrobe.id &&
    wardrobe.id !== 'new' &&
    (!set || set.collection !== 'fashion' || set.setName !== wardrobe.name)
  ) {
    useWardrobeDraft.setState({ seasons: wardrobe.seasons })
    alert('The set changed while paused. Select the set again before saving.')
  } else useWardrobeDraft.setState(wardrobe)
  useShades.setState({ ...saved.shades, version: useShades.getState().version })
}
export async function loadBatchPhoto(batch: Batch) {
  const { kind, colourless, cover } = useEditorDraft.getState()
  const outside = !cover && (collection() === 'fashion' || kind === 'Fragrances' || colourless)
  if ((await attachPhoto(batch.files[batch.grouped], outside)) && useEditorDraft.getState().batch === batch)
    useEditorDraft.setState({ batch: { ...batch, grouped: batch.grouped + 1 } })
}
export function startBatch(files: File[]) {
  if (!files.length || isReadOnly()) return
  const batch = { files, processed: 0, grouped: 0, variant: false }
  useEditorDraft.setState({ batch })
  void loadBatchPhoto(batch)
}
export function advanceBatch() {
  const { batch } = useEditorDraft.getState()
  if (!batch) return
  const count = Math.max(1, batch.grouped)
  if (count === batch.files.length) {
    useEditorDraft.setState({ batch: null, open: false })
    return
  }
  continueEntry(batch.variant)
  const next = { ...batch, files: batch.files.slice(count), processed: batch.processed + count, grouped: 0 }
  useEditorDraft.setState({ batch: next })
  void loadBatchPhoto(next)
}
