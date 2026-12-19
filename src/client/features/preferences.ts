import { endSelection } from '../stores/selection.ts'
import { useConnection } from '../stores/connection.ts'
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
  if (enabled) endSelection()
  useConnection.setState({ preferredMode: enabled })
  if (persist)
    try {
      localStorage.setItem('aurea-hubby-mode', String(enabled))
    } catch {}
}
export function restorePreferences() {
  try {
    migratePreference(localStorage, 'hubby-mode')
    migratePreference(localStorage, 'search-open')
    migratePreference(sessionStorage, 'reload-view')
  } catch {}

  try {
    setHubbyMode(localStorage.getItem('aurea-hubby-mode') === 'true')
  } catch {}
}
