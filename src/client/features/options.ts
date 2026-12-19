import { $ } from './controls.ts'
import { browPans } from '../../domain/products.ts'
export function editingBrowPans() {
  return browPans($('kind').value, $('format').value)
}
