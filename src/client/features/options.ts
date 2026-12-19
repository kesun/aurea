import { finishEffects, $, opts, clearCrystal, specs, alphabetical } from './controls.ts'
import { finishIcon } from './controls.ts'
import { browPans } from '../../domain/products.ts'

const finishGuide =
  '<summary>Finish guide</summary><dl>' +
  Object.entries(finishEffects)
    .map(([name, effect]) => '<dt>' + finishIcon(name) + name + '</dt><dd>' + effect + '</dd>')
    .join('') +
  '</dl>'

export const scentKeys = ['volume', 'remaining', 'topNotes', 'heartNotes', 'baseNotes']

export function editingBrowPans() {
  return browPans($('kind').value, $('format').value)
}
export function bindOptions() {
  $('clearTexture').innerHTML =
    '<option value="">Not specified</option>' + opts(Object.keys(finishEffects).sort())

  $('clearTexture').onchange = () => {
    $('clearSample').innerHTML = clearCrystal + finishIcon($('clearTexture').value)
  }

  $('clearHelp').innerHTML = $('finishHelp').innerHTML = $('scanHelp').innerHTML = finishGuide

  for (const spec of Object.values(specs)) {
    spec.forms = alphabetical(spec.forms)
    if (['Scent family', 'Undertone', 'Wear'].includes(spec.detail)) spec.values = alphabetical(spec.values)
  }

  $('scentFilter').innerHTML = opts(['All scent families', ...specs.Fragrances.values])
}
