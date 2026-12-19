import { create } from 'zustand'
export const useHistoryMenu = create<{ active: string | null }>(() => ({ active: null }))
