import type { Ref } from 'react'
import { useConnection } from '../stores/connection'
import { enableOffline } from '../features/sync'
import { exportLibrary, importLibrary } from '../features/backups'
import { Dialog } from '../components/Dialog'
import { CloseButton } from '../components/CloseButton'
export function BackDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const { busy, offline, preferredMode, canEnableOffline } = useConnection()
  const recovery = location.protocol === 'file:'
  const locked = offline || preferredMode
  return (
    <Dialog ref={ref} id={'back'}>
      <div className={'row'}>
        <h2>{'Backups'}</h2>
        <CloseButton />
      </div>
      <p>
        {recovery
          ? 'Export this earlier collection before moving it to the computer. Keep the original export.'
          : 'One backup includes Beauty and Fashion. Import replaces both collections on all devices. A Beauty-only backup will clear Fashion.'}
      </p>
      <div className={'row'}>
        <button
          hidden={!canEnableOffline}
          disabled={busy}
          id={'enableOffline'}
          onClick={(e) => {
            enableOffline()
            e.currentTarget.closest('dialog')?.close()
          }}
        >
          {'Save for offline browsing'}
        </button>
        <button
          className={'primary'}
          id={'download'}
          disabled={busy || (offline && !recovery)}
          onClick={exportLibrary}
        >
          {'Export both collections'}
        </button>
        <label className={'file'} id={'importBackup'} hidden={locked}>
          {'Import backup'}
          <input
            hidden
            id={'upload'}
            disabled={locked || busy}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              const dialog = e.currentTarget.closest('dialog')
              if (file) void importLibrary(file, () => dialog?.close())
            }}
            type={'file'}
            accept={'.json'}
          />
        </label>
      </div>
    </Dialog>
  )
}
