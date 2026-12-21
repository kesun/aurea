import { useSelection, useGallery } from '../stores/selection.ts'
import { useNavigation } from '../stores/navigation.ts'

export function gridPhoto(src: string) {
  const size =
    useSelection.getState().library ||
    useGallery.getState().views[useNavigation.getState().world === 'fashion' ? 2 : 0]
      ? 400
      : 600
  return src.replace(/^\/photo\/([a-f0-9]{64})$/, '/thumb/' + size + '/$1')
}
