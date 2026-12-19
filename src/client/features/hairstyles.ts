import { changeKind } from './editorOptions.ts'
import { $ } from './controls.ts'
import { session } from './session.ts'
import { edit } from './editor.ts'

export function addAccessory() {
  if (session.hubbyMode) return
  edit()
  changeKind('Hair accessories')
  $('styleEditor').open = true
}
