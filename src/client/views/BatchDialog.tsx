import { Dialog } from '../components/Dialog'
import { DialogHeader } from '../components/DialogHeader'
export function BatchDialog() {
  return (
    <Dialog id={'batchDialog'} aria-labelledby={'batchTitle'}>
      <form id={'batchForm'}>
        <DialogHeader id="batchTitle" title="Bulk edit" closeId="batchClose" />
        <p id={'batchHint'} />
        <div id={'batchFields'} />
        <div className={'row batchFooter'}>
          <small id={'batchChanges'} role={'status'} />
          <button className={'right primary'} id={'batchApply'} disabled>
            {'Apply changes'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
