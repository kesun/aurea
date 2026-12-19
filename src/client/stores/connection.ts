import { create } from 'zustand'
interface Connection {
  offline: boolean
  preferredMode: boolean
  busy: boolean
  connecting: boolean
  canEnableOffline: boolean

  message: string
  progress: string
  hideProgress: boolean
}
export const useConnection = create<Connection>(() => ({
  offline: false,
  preferredMode: false,
  busy: false,
  connecting: false,
  canEnableOffline: false,
  message: 'Connecting to computer…',
  progress: '',
  hideProgress: true,
}))
export function isReadOnly() {
  const { offline, preferredMode } = useConnection.getState()
  return offline || preferredMode
}
export function statusText(message: string) {
  useConnection.setState({ message })
}
export function syncProgress(progress: string, hideProgress: boolean) {
  useConnection.setState({ progress, hideProgress })
}
