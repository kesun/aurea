import { useSelection, endSelection } from '../stores/selection.ts'
import { useNavigation, type BeautyView, type FashionView } from '../stores/navigation.ts'

import { reset, reconcileFilters } from './collection.ts'

export function switchView(view: BeautyView | FashionView) {
  const fashion = view === 'wardrobe' || view === 'hair' || view === 'outfit'
  const switching = useNavigation.getState().fashion !== fashion
  if (useSelection.getState().library) endSelection()
  useNavigation.setState({
    fashion,
    fashionView: fashion ? view : 'wardrobe',
    beautyView: fashion ? useNavigation.getState().beautyView : view,
  })
  if (switching) {
    reset()
  } else reconcileFilters()
}
