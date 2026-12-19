import type { Product } from './types.ts'
import { $ } from './controls.ts'

export const stockFields = ['backupCount', 'refillCount']

export function validStock(p: Partial<Product>) {
  return stockFields.every(
    (key) => p[key] === undefined || (Number.isSafeInteger(p[key]) && Number(p[key]) >= 0),
  )
}

export function stockLabel(p: Partial<Product>) {
  return stockFields
    .map((key, i) => {
      const n = p[key]
      return n ? n + ' ' + (i ? 'refill' : 'backup') + (n === 1 ? '' : 's') : ''
    })
    .filter(Boolean)
    .join(' · ')
}

export function readStock() {
  return Object.fromEntries(stockFields.map((key) => [key, Number($(key).value)]))
}

export function updateStockSummary() {
  const counts = readStock()
  const label = validStock(counts) && stockLabel(counts)
  $('stockSummary').textContent = label ? ' · ' + label : ''
}
export function bindStock() {
  for (const key of stockFields) $(key).oninput = updateStockSummary
}
