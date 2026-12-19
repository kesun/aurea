import { $ } from './controls.ts'
export function bindGrid() {
  function showHairFilters(open: boolean) {
    $('hairPanel').hidden = !open
    $('hairToggle').setAttribute('aria-expanded', String(open))
    $('hairClear').hidden = open || !$('hairActive').textContent
    try {
      localStorage.setItem('aurea-hair-search-open', String(open))
    } catch {}
  }
  $('hairToggle').onclick = () => showHairFilters($('hairPanel').hidden)
  try {
    showHairFilters(localStorage.getItem('aurea-hair-search-open') !== 'false')
  } catch {}
}
