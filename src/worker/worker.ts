import { precache, matchPrecache } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
declare const self: ServiceWorkerGlobalScope
declare const PRECACHE: { url: string; revision: string | null }[]
const shellPaths = new Set(PRECACHE.map((entry) => entry.url))
precache(PRECACHE)
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) =>
  event.waitUntil(Promise.all([self.clients.claim(), caches.delete('aurea-shell-1')])),
)

// Request the current build online. Only fall back to a fully installed shell.
registerRoute(
  ({ request, sameOrigin, url }) => sameOrigin && url.pathname === '/' && request.mode === 'navigate',
  async ({ request }) => {
    try {
      const response = await fetch(request, { signal: AbortSignal.timeout(3000) })
      if (response.ok) return response
    } catch {}
    return (await matchPrecache('/')) ?? Response.error()
  },
)
registerRoute(
  ({ sameOrigin, url }) => sameOrigin && shellPaths.has(url.pathname + url.search),
  async ({ request }) => (await matchPrecache(request)) ?? fetch(request),
)

// The inventory client publishes media and metadata together. Keep this cache across upgrades.
registerRoute(
  ({ sameOrigin, request, url }) =>
    sameOrigin &&
    !request.headers.has('X-Offline-Copy') &&
    /^\/(photo|thumb\/(400|600))\/[a-f0-9]{64}$/.test(url.pathname),
  async ({ request, url }) => {
    const cache = await caches.open('aurea-photos-1')
    const saved = await cache.match(request)
    if (saved) return saved
    if (url.pathname.startsWith('/thumb/')) {
      const original = await cache.match('/photo/' + url.pathname.split('/').pop())
      if (original) return original
    }
    return fetch(request)
  },
)
// Library requests, writes and exports always use the network.
