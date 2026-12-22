import type { ZodType } from 'zod'

// Only subscribe the persistent playground stores. Atelier editors are disposable.
export function sessionDraft<T>(key: string, schema: ZodType<T>, empty: T) {
  return {
    read(): T {
      try {
        const value = sessionStorage.getItem(key)
        return value === null ? empty : schema.parse(JSON.parse(value))
      } catch {
        return empty
      }
    },
    save(value: T, previous: T) {
      if (value === previous) return
      try {
        sessionStorage.setItem(key, JSON.stringify(schema.parse(value)))
      } catch {
        // Storage can be unavailable or full. Editing still works in memory.
      }
    },
  }
}
