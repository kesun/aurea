import { useSelection } from '../stores/selection.ts'
import { useFilters, restoreCriteria } from '../stores/filters.ts'
import { useNavigation, restoreNavigation } from '../stores/navigation.ts'
import { useAvailability, setAvailability } from '../stores/availability.ts'

import { families } from '../../engines/colour.ts'
import { useConnection } from '../stores/connection.ts'
const loadedBuild =
  document.querySelector?.<HTMLMetaElement>('meta[name="aurea-build"]')?.content || '__AUREA_BUILD__'

const viewKey = 'aurea-reload-view-2'

export function reloadIfChanged(response: Response) {
  const version = response.headers.get('X-Aurea-Build')
  if (
    !!useSelection.getState().library ||
    !version ||
    version === loadedBuild ||
    useConnection.getState().busy ||
    document.hidden ||
    document.querySelector('dialog[open]')
  )
    return false
  try {
    const { family, target, ...saved } = useFilters.getState()
    const availability = useAvailability.getState().value
    const filters = {
      ...saved,
      availabilityFilter: availability === 'all' ? '' : availability,
    }
    sessionStorage.setItem(
      viewKey,
      JSON.stringify({
        navigation: useNavigation.getState(),
        family,
        target,
        filters,
        y: window.scrollY,
      }),
    )
  } catch {}
  location.reload()
  return true
}

export function restoreView() {
  let view
  try {
    view = JSON.parse(sessionStorage.getItem(viewKey) ?? 'null')
    sessionStorage.removeItem(viewKey)
  } catch {
    return
  }
  if (!view?.filters) return
  restoreNavigation(view.navigation ?? {})
  restoreCriteria({
    ...view.filters,
    family: Object.hasOwn(families, view.family) ? view.family : '',
    target: /^#[a-f0-9]{6}$/i.test(view.target) ? view.target : '',
  })
  setAvailability(useNavigation.getState().world === 'fashion' ? 'all' : view.filters.availabilityFilter)
  requestAnimationFrame(() => window.scrollTo(0, view.y))
}
