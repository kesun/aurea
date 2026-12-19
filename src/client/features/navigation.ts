import { useSelection, endSelection } from '../stores/selection.ts'
import { useNavigation, type BeautyView } from '../stores/navigation.ts'

import { reset, reconcileFilters } from './collection.ts'

export function switchView(view: BeautyView | 'wardrobe' | 'hair') {
  const fashion = view === 'wardrobe' || view === 'hair'
  const switching = useNavigation.getState().fashion !== fashion
  if (useSelection.getState().library) endSelection()
  useNavigation.setState({
    fashion,
    hairView: view === 'hair',
    beautyView: fashion ? useNavigation.getState().beautyView : view,
  })
  if (switching) {
    reset()
  } else reconcileFilters()
}
