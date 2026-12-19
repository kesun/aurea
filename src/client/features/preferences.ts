import { $ } from './controls.ts'
import { session } from './session.ts'
import { render } from './collection.ts'

let originalBrand: string, originalIcon: string
const originalTitle = document.title || 'Auréa'

const eggplantLogo = `<svg class="emblem" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs>
<linearGradient id="eggGold" x1="0" y1="0" x2=".42" y2="1">
 <stop stop-color="#9a510f"/><stop offset=".22" stop-color="#fff4a8"/><stop offset=".36" stop-color="#ce781c"/><stop offset=".56" stop-color="#ffdf78"/><stop offset=".7" stop-color="#fff6c4"/><stop offset=".86" stop-color="#b35a11"/><stop offset="1" stop-color="#ffce61"/>
</linearGradient>
<radialGradient id="berry" cx=".47" cy=".59" r=".58">
 <stop stop-color="#f5caff"/><stop offset=".46" stop-color="#ca85f8"/><stop offset=".78" stop-color="#8435bc"/><stop offset="1" stop-color="#391064"/>
</radialGradient>
<linearGradient id="peridot" x2=".3" y2="1"><stop stop-color="#fffeb6"/><stop offset=".48" stop-color="#a8e073"/><stop offset="1" stop-color="#137052"/></linearGradient>
<path id="eggStone" d="M40 11C23 10 31 23 14 28C-6 34 4 65 28 60Q53 55 53 24Q53 13 40 11Z"/>
<path id="eggLeaves" d="M42 12Q46 1 54 3Q59 5 54 9Q51 9 49 14Q61 16 59 29L48 23L43 31L38 20L26 21Q29 10 42 12Z"/>
<clipPath id="eggCut"><use href="#eggStone"/></clipPath>
<path id="eggGlint" fill="#fffef0" d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"/>
</defs>
<g stroke-linejoin="round" stroke-linecap="round">
<use href="#eggStone" fill="url(#berry)" stroke="#87420e" stroke-width="3.5"/>
<g clip-path="url(#eggCut)">
 <path fill="#531288" d="M1 42 13 48 10 59ZM10 59 22 53 31 61ZM31 61 39 49 51 45ZM45 35 54 21 54 45ZM14 28 29 31 35 12Z"/>
 <path fill="#d897ff" d="M1 42 14 28 13 37ZM10 59 13 48 22 53ZM31 61 28 54 39 49ZM39 49 45 35 51 45ZM29 31 39 15 40 30Z"/>
 <path fill="#fcdeff" d="M5 36 19 26 25 30 14 33ZM17 57 22 53 29 54ZM42 45 49 39 45 35Z"/>
 <path fill="#7825ab" d="M2 39 13 37 13 48ZM22 53 28 54 31 61ZM45 35 40 30 53 23Z"/>
 <path fill="#fff" opacity=".22" d="M12 38 24 30 40 30 45 35 33 34 21 35Z"/>
</g>
<use href="#eggStone" fill="none" stroke="url(#eggGold)" stroke-width="2.25"/>
<use href="#eggLeaves" fill="url(#peridot)" stroke="#884510" stroke-width="3.3"/>
<path fill="#247350" d="M27 21 43 15 38 20ZM43 30 43 15 48 23ZM49 14 53 9 56 6 47 10ZM43 15 58 28 48 23Z"/>
<path fill="#edffac" d="M29 18 38 12 43 15ZM43 15 53 16 58 24Z"/>
<use href="#eggLeaves" fill="none" stroke="url(#eggGold)" stroke-width="2"/>
<circle cx="43" cy="15" r="2.5" fill="#fff2ce" stroke="#ca8428"/>
<path fill="none" stroke="white" stroke-width="2.6" d="M10 40Q11 36 16 34"/>
<use href="#eggGlint" x="19" y="32"/><use href="#eggGlint" transform="translate(46 38) scale(.66)"/>
<g transform="rotate(12 28 43)" stroke="#30113f">
 <path stroke="#ff89af" stroke-width="4.6" d="M15 46h3m21 0h3"/>
 <path stroke-width="4.3" d="M20 40v2m17-2v2"/>
 <path fill="none" stroke-width="2.5" d="M25 44q3.5 6 7 0"/>
 <path stroke="white" stroke-width="1.3" d="M19.5 39.7h.2m16.8 0h.2"/>
</g></g></svg>`

// Carry existing preferences forward once, without overwriting newer choices.
function migratePreference(storage: Storage, setting: string) {
  const key = 'aurea-' + setting
  if (storage.getItem(key) !== null) return
  const old = Object.keys(storage).find(
    (k) => k.split('-').length === setting.split('-').length + 1 && k.endsWith('-' + setting),
  )
  if (old) storage.setItem(key, storage.getItem(old)!)
}

export function setHubbyMode(enabled: boolean, persist = true) {
  session.preferredMode = enabled
  session.hubbyMode = session.offline || enabled
  $('wordmark').innerHTML = enabled ? eggplantLogo + 'Zaloupeau' : originalBrand
  $('wordmark').classList.toggle('playful', enabled)
  document.title = enabled ? originalTitle.replace('Auréa', 'Zaloupeau') : originalTitle
  $('siteIcon').href = enabled
    ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(eggplantLogo)
    : originalIcon
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="application-name"],meta[name="apple-mobile-web-app-title"]',
  ))
    meta.content = enabled ? 'Zaloupeau' : 'Auréa'
  $('hubbyMode').setAttribute('aria-checked', String(enabled))
  enabled = session.hubbyMode
  $('editor').classList.toggle('locked', enabled)
  $('recoverProducts').classList.toggle('locked', enabled)
  $('add').hidden = $('importBackup').hidden = $('upload').disabled = enabled
  if (persist)
    try {
      localStorage.setItem('aurea-hubby-mode', String(session.preferredMode))
    } catch {}
}
export function bindPreferences() {
  originalBrand = $('wordmark').innerHTML
  originalIcon = $('siteIcon').href
  try {
    migratePreference(localStorage, 'hubby-mode')
    migratePreference(localStorage, 'search-open')
    migratePreference(sessionStorage, 'reload-view')
  } catch {}

  try {
    setHubbyMode(localStorage.getItem('aurea-hubby-mode') === 'true')
  } catch {}

  $('hubbyMode').onclick = () => {
    setHubbyMode(!session.hubbyMode)
    render()
  }
}
