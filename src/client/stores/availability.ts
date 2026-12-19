import { create } from 'zustand'

export type Availability = 'all' | 'available' | 'aside'
export const useAvailability = create<{ value: Availability }>(() => ({ value: 'all' }))

export function setAvailability(value: unknown) {
  useAvailability.setState({ value: value === 'available' || value === 'aside' ? value : 'all' })
}

export function matchesAvailability(product: { setAside?: boolean }, value: Availability) {
  return value === 'all' || Boolean(product.setAside) === (value === 'aside')
}
