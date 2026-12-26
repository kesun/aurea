import { reconnect } from '../features/sync'
import { useConnection } from '../stores/connection'
import styles from './Connection.module.css'
const commit = document.querySelector<HTMLMetaElement>('meta[name="aurea-commit"]')?.content
export function ConnectionStatus() {
  const message = useConnection((s) => s.message)
  return (
    <small id="state" role="status">
      {message}
      {commit && (
        <code className={styles.commit} title="Git commit">
          {commit}
        </code>
      )}
    </small>
  )
}
export function CopyStatus() {
  const progress = useConnection((s) => s.progress)
  const hideProgress = useConnection((s) => s.hideProgress)
  return (
    <p id="copyStatus" role="status" className={styles.progress} hidden={hideProgress}>
      {progress}
    </p>
  )
}

export function OfflineNotice() {
  const offline = useConnection((s) => s.offline)
  const connecting = useConnection((s) => s.connecting)
  return (
    <p id="offlineNotice" hidden={!offline} style={{ textAlign: 'center', margin: '12px auto 0' }}>
      Offline · View only. Reconnect to your computer to edit.{' '}
      <button id="reconnect" type="button" disabled={connecting} aria-busy={connecting} onClick={reconnect}>
        {connecting ? 'Connecting…' : 'Retry connection'}
      </button>
    </p>
  )
}
