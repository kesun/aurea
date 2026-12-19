import { create } from 'zustand'
type Panel = 'archive' | 'overview' | null
export const useSummary = create<{ panel: Panel }>(() => ({ panel: null }))
export function openArchive() {
  useSummary.setState({ panel: 'archive' })
}
export function openOverview() {
  useSummary.setState({ panel: 'overview' })
}
export function closeSummary(panel: Panel) {
  if (useSummary.getState().panel === panel) useSummary.setState({ panel: null })
}
