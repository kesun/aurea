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
