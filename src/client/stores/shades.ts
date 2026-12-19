import { create } from 'zustand'
import type { PanRow } from '../features/types.ts'
interface ShadeState {
  version: number
  rows: PanRow[]
  focus: number
  tier: number
  photos: number
}
export const useShades = create<ShadeState>(() => ({ rows: [], version: 0, focus: -1, tier: 0, photos: 0 }))
export const shadeRows = () => useShades.getState().rows
export function patchShade(id: number, changes: Partial<PanRow>) {
  useShades.setState(({ rows }) => ({
    rows: rows.map((row) => (row.id === id ? { ...row, ...changes } : row)),
  }))
}
