import { Dialog } from '../components/Dialog'
import { CloseButton } from '../components/CloseButton'
export function BackDialog() {
  return (
    <Dialog id={'back'}>
      <div className={'row'}>
        <h2>{'Backups'}</h2>
        <CloseButton />
      </div>
      <p>
        {
          'One backup includes Beauty and Fashion. Import replaces both collections on all devices. A Beauty-only backup will clear Fashion.'
        }
      </p>
      <div className={'row'}>
        <button hidden id={'enableOffline'}>
          {'Save for offline browsing'}
        </button>
        <button className={'primary'} id={'download'}>
          {'Export both collections'}
        </button>
        <label className={'file'} id={'importBackup'}>
          {'Import backup'}
          <input hidden id={'upload'} type={'file'} accept={'.json'} />
        </label>
      </div>
    </Dialog>
  )
}
