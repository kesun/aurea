import { useNavigation, type BeautyView } from '../stores/navigation.ts'
import { session } from './session.ts'
import { endSelection } from '../stores/selection.ts'
import { configureCollection } from './wardrobe.ts'
import { reset, render } from './collection.ts'

export function switchView(view: BeautyView | 'wardrobe' | 'hair') {
  const fashion = view === 'wardrobe' || view === 'hair'
  const switching = session.fashion !== fashion
  if (session.selecting) endSelection()
  useNavigation.setState({
    fashion,
    hairView: view === 'hair',
    beautyView: fashion ? session.beautyView : view,
  })
  if (switching) {
    configureCollection()
    reset()
  } else render()
}
