import { useEffect, useState } from 'react'
import { reconnect, writeShared } from '../features/sync'
import { readBrowserProducts } from '../api/recovery'
import { useInventory } from '../api/library'
import type { Product } from '../features/types'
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
      {location.protocol === 'file:' ? (
        <a href="http://127.0.0.1:4782/">Open Auréa on this computer</a>
      ) : (
        <>
          Offline · View only. Reconnect to your computer to edit.{' '}
          <button id="reconnect" type="button" onClick={reconnect}>
            {connecting ? 'Connecting…' : 'Retry connection'}
          </button>
        </>
      )}
    </p>
  )
}
export function RecoverProducts() {
  const { busy, offline, preferredMode } = useConnection()
  const inventory = useInventory()
  const [saved, setSaved] = useState<Product[]>([])
  useEffect(() => {
    if (location.protocol === 'file:') return
    let active = true
    readBrowserProducts()
      .then((items) => {
        if (active) setSaved(items as Product[])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return (
    <button
      hidden={!saved.length || offline || preferredMode}
      disabled={!inventory || busy}
      id="recoverProducts"
      onClick={() => {
        if (
          inventory &&
          confirm(
            'Append ' +
              saved.length +
              ' earlier products from this browser? Existing products stay in place. Copy only once to avoid duplicates.',
          )
        )
          void writeShared([...saved, ...inventory.items], () => setSaved([]))
      }}
    >
      Copy earlier browser products
    </button>
  )
}
