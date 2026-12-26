import { create } from 'zustand'
export type WriteAction =
  'lookbook' | 'today' | 'save' | 'saveNext' | 'remove' | 'saveHair' | 'batchApply' | 'batchDelete' | 'import'
interface Connection {
  offline: boolean
  preferredMode: boolean
  busy: false | WriteAction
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
export function isReadOnly({ offline, preferredMode } = useConnection.getState()) {
  return offline || preferredMode
}
export function statusText(message: string) {
  useConnection.setState({ message })
}
export function syncProgress(progress: string, hideProgress: boolean) {
  useConnection.setState({ progress, hideProgress })
}
