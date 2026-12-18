// The original browser database predates the current item schema. Keep it read-only.
export async function readBrowserProducts(): Promise<unknown[]> {
  if (!window.indexedDB) throw Error('Browser storage unavailable')
  if (!indexedDB.databases) return []
  const candidates = (await indexedDB.databases()).filter((d) => d.version === 1 && d.name)
  if (candidates.length !== 1) return []
  const [{ name }] = candidates
  if (!name) return []
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onupgradeneeded = () => {
      request.transaction?.abort()
      resolve([])
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const old = request.result
      try {
        if (old.objectStoreNames.length !== 1 || !old.objectStoreNames.contains('products'))
          return resolve([])
        const read = old.transaction('products', 'readonly').objectStore('products').getAll()
        read.onsuccess = () =>
          resolve(
            read.result.every((p) => p && typeof p.kind === 'string' && Array.isArray(p.shades))
              ? read.result
              : [],
          )
        read.onerror = () => reject(read.error)
      } finally {
        old.close()
      }
    }
  })
}
