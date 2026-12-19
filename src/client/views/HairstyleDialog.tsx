import { Dialog } from '../components/Dialog'
import { DialogHeader } from '../components/DialogHeader'
export function HairstyleDialog() {
  return (
    <Dialog id={'hairDialog'} aria-labelledby={'hairTitle'}>
      <DialogHeader id="hairTitle" closeId="hairClose" />
      <div id={'hairBody'}>
        <div id={'hairContents'} />
        <div className={'styleTags'} id={'hairFlags'} />
        <div className={'row'}>
          <button id={'saveHair'} className={'right primary'}>
            {'Save preferences'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
