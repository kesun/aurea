import type { Product } from './types.ts'

export const freshID = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')

export function ensureIDs(list: Product[]) {
  const seen = new Set()
  return list.map((p) => {
    if (p.uid && !seen.has(p.uid)) {
      seen.add(p.uid)
      return p
    }
    const uid = freshID()
    seen.add(uid)
    return { ...p, uid }
  })
}
