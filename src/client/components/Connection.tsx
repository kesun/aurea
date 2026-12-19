import { reconnect } from '../features/sync'
import { useConnection } from '../stores/connection'
import styles from './Connection.module.css'
export function ConnectionStatus() {
  const message = useConnection((s) => s.message)
  return (
    <small id="state" role="status">
      {message}
    </small>
  )
}
export function CopyStatus() {
  const { progress, hideProgress } = useConnection()
  return (
    <p id="copyStatus" role="status" className={styles.progress} hidden={hideProgress}>
      {progress}
    </p>
  )
}

export function OfflineNotice() {
  const { offline, connecting } = useConnection()
  return (
    <p id="offlineNotice" hidden={!offline} style={{ textAlign: 'center', margin: '12px auto 0' }}>
      Offline · View only. Reconnect to your computer to edit.{' '}
      <button id="reconnect" type="button" onClick={reconnect}>
        {connecting ? 'Connecting…' : 'Retry connection'}
      </button>
    </p>
  )
}
