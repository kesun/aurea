import { endSelection } from '../stores/selection.ts'
import { useConnection } from '../stores/connection.ts'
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
    setHubbyMode(localStorage.getItem('aurea-hubby-mode') === 'true')
  } catch {}
}
