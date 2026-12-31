import { ShortcutSetup } from './ShortcutSetup'
import { useState, type Ref } from 'react'
import { useConnection } from '../stores/connection'
import { enableOffline } from '../features/sync'
import { exportLibrary, importLibrary } from '../features/backups'
import { Dialog } from '../components/Dialog'
import { CloseButton } from '../components/CloseButton'
type Transfer = 'import' | 'export' | 'offline'
export function BackDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const busy = useConnection((s) => s.busy)
  const offline = useConnection((s) => s.offline)
  const preferredMode = useConnection((s) => s.preferredMode)
  const canEnableOffline = useConnection((s) => s.canEnableOffline)
  const progress = useConnection((s) => s.progress)
  const locked = offline || preferredMode
  const [session, newSession] = useState(0)
  const [transfer, setTransfer] = useState<Transfer | null>(null)
  const pending = !!busy || !!transfer
  async function run(kind: Transfer, action: () => Promise<void>) {
    if (pending) return
    setTransfer(kind)
    try {
      await action()
    } finally {
      setTransfer(null)
    }
  }
  return (
    <Dialog ref={ref} id={'back'} onClose={() => newSession((s) => s + 1)}>
      <div className={'row'}>
        <h2>{'Backups'}</h2>
        <CloseButton />
      </div>
      <p>
        Importing a version 2 backup replaces both collections and hairstyle preferences on all devices. A
        Beauty-only backup will clear Fashion.
      </p>
      {transfer === 'offline' && <p role="status">{progress || 'Preparing offline copy…'}</p>}
      <div className={'row'}>
        <button
          hidden={!canEnableOffline && transfer !== 'offline'}
          disabled={pending || offline}
          aria-busy={transfer === 'offline'}
          id="enableOffline"
          onClick={(e) => {
            const dialog = e.currentTarget.closest('dialog')
            void run('offline', async () => {
              await enableOffline()
              dialog?.close()
            })
          }}
        >
          {transfer === 'offline' ? 'Saving offline…' : 'Save for offline browsing'}
        </button>
        <button
          className={'primary'}
          id={'download'}
          disabled={pending || offline}
          aria-busy={transfer === 'export'}
          onClick={() => run('export', exportLibrary)}
        >
          {transfer === 'export' ? 'Exporting…' : 'Export both collections'}
        </button>
        <label
          className={'file'}
          id={'importBackup'}
          hidden={locked}
          aria-disabled={pending}
          aria-busy={transfer === 'import'}
        >
          {transfer === 'import' ? 'Importing…' : 'Import backup'}
          <input
            hidden
            id={'upload'}
            disabled={locked || pending}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              const dialog = e.currentTarget.closest('dialog')
              if (file) void run('import', () => importLibrary(file, () => dialog?.close()))
            }}
            type={'file'}
            accept={'.json'}
          />
        </label>
      </div>
      {!locked && <ShortcutSetup key={session} />}
    </Dialog>
  )
}
