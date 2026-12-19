import { create } from 'zustand'
interface HistoryMenu {
  lookup: (field: string, query: string) => string[]
  choosePlace: () => void
  active: string | null
}
export const useHistoryMenu = create<HistoryMenu>(() => ({
  lookup: () => [],
  choosePlace: () => {},
  active: null,
}))
