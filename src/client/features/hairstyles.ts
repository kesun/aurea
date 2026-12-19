import { $ } from './controls.ts'
import { session } from './session.ts'
import { edit } from './editor.ts'

export function addAccessory() {
  if (session.hubbyMode) return
  edit()
  $('kind').value = 'Hair accessories'
  $('kind').onchange!(new Event('change'))
  $('styleEditor').open = true
}
