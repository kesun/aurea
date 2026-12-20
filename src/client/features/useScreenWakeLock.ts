import { useEffect } from 'react'

export function useScreenWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return

    let pending: Promise<WakeLockSentinel> | undefined
    function release() {
      // Leaving the view can happen before the browser grants the lock.
      void pending?.then((lock) => lock.release()).catch(() => {})
      pending = undefined
    }
    function syncVisibility() {
      if (document.visibilityState !== 'visible') return release()
      if (pending) return
      pending = navigator.wakeLock.request('screen')
      // Power saving or browser policy can deny the request. Keep the guide usable.
      void pending.catch(() => {})
    }

    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility)
      release()
    }
  }, [enabled])
}
