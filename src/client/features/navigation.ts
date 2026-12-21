import { useSelection, endSelection } from '../stores/selection.ts'
import { useNavigation, destinations, worlds, type View, type World } from '../stores/navigation.ts'
import { useFilters } from '../stores/filters.ts'
import { setAvailability, useAvailability } from '../stores/availability.ts'
import { reconcileFilters } from './collection.ts'

function criteria() {
  return { filters: useFilters.getState(), availability: useAvailability.getState().value }
}
const saved: Partial<Record<World, ReturnType<typeof criteria>>> = {}
export function switchView(view: View) {
  const world = worlds.find((w) => destinations[w].some((v) => v === view))!
  const previous = useNavigation.getState()
  if (useSelection.getState().library) endSelection()
  if (previous.world !== world) {
    if (previous.world !== 'atelier') saved[previous.world] = criteria()
    useFilters.setState(saved[world]?.filters ?? useFilters.getInitialState())
    setAvailability(saved[world]?.availability)
  }
  useNavigation.setState({ world, last: { ...previous.last, [world]: view } })
  reconcileFilters()
}
