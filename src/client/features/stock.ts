import type { Product } from './types.ts'
import type { editorDraft } from '../stores/editor.ts'

export const stockFields = ['backupCount', 'refillCount'] as const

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

export function readStock(draft: ReturnType<typeof editorDraft>) {
  return { backupCount: Number(draft.backupCount), refillCount: Number(draft.refillCount) }
}
