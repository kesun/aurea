import { create } from 'zustand'
interface Connection {
  message: string
  progress: string
  hideProgress: boolean
}
export const useConnection = create<Connection>(() => ({
  message: 'Connecting to computer…',
  progress: '',
  hideProgress: true,
}))
export function statusText(message: string) {
  useConnection.setState({ message })
}
export function syncProgress(progress: string, hideProgress: boolean) {
  useConnection.setState({ progress, hideProgress })
}
