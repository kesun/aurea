import { Dialog } from '../components/Dialog'
import { DialogHeader } from '../components/DialogHeader'
export function SetViewDialog() {
  return (
    <Dialog id={'setView'} aria-labelledby={'setTitle'}>
      <DialogHeader id="setTitle" />
      <div className={'pieces'} id={'setPieces'} />
      <button type={'button'} id={'joinSet'}>
        {'＋ Add another piece'}
      </button>
    </Dialog>
  )
}
