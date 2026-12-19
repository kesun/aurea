import { useEditorDraft } from '../stores/editor.ts'

import { browPans } from '../../domain/products.ts'
export function editingBrowPans() {
  return browPans(useEditorDraft.getState().kind, useEditorDraft.getState().format)
}
