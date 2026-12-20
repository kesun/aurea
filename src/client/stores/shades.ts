import { create } from 'zustand'
import type { PanRow, Tier } from '../features/types.ts'
interface ShadeState {
  version: number
  removed: { row: PanRow; index: number } | null
  rows: PanRow[]
  focus: number
  tier: number
  tiers: Tier[]
  choosing: boolean
  scan: string | null
  uploading: boolean
  action: 'select' | 'add' | 'move'
}
export const useShades = create<ShadeState>(() => ({
  removed: null,
  rows: [],
  version: 0,
  focus: -1,
  tier: 0,
  tiers: [],
  choosing: false,
  scan: null,
  uploading: false,
  action: 'add',
}))
export const shadeRows = () => useShades.getState().rows
export function patchShade(id: number, changes: Partial<PanRow>) {
  useShades.setState(({ rows }) => ({
    rows: rows.map((row) => (row.id === id ? { ...row, ...changes } : row)),
  }))
}
