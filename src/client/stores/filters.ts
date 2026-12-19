import { create } from 'zustand'
export const emptyFilters = {
  query: '',
  brandFilter: '',
  seriesFilter: '',
  setFilter: '',
  placeFilter: '',
  aestheticFilter: '',
  wearFilter: '',
  category: '',
  finish: '',
  scentFilter: '',
  seasonFilter: '',
  family: '',
  target: '',
}
export type Criteria = typeof emptyFilters
export const useFilters = create(() => ({
  ...emptyFilters,
  custom: '#ac5272',
  totals: new Map<string, number>(),
}))
export function restoreCriteria(saved: Record<string, unknown>) {
  const criteria = { ...emptyFilters }
  for (const key of Object.keys(criteria) as (keyof Criteria)[]) {
    const value = saved[key]
    if (
      typeof value === 'string' &&
      !['All categories', 'All products', 'All finishes', 'All scent families', 'All seasons'].includes(
        key === 'query' ? '' : value,
      )
    )
      criteria[key] = value
  }
  useFilters.setState({
    ...criteria,
    custom:
      typeof saved.custom === 'string' && /^#[a-f0-9]{6}$/i.test(saved.custom) ? saved.custom : '#ac5272',
  })
}
export const useSorting = create(() => ({ keys: ['', '', ''] }))
