/*
 * Service worker: offline fallback page and a cache for immutable build assets.
 *
 * - Pages always come from the network (they're personal and change constantly). If the network is gone,
 *   an offline page is shown instead of the browser's error screen.
 * - Hashed build assets (/_next/static) are immutable, so they're served cache-first for fast repeat loads.
 * - Nothing else is cached: no API responses, no photos, no messages. Private data never touches Cache Storage.
 */
const VERSION = 'v1'
const SHELL_CACHE = `app-shell-${VERSION}`
const STATIC_CACHE = `app-static-${VERSION}`
const OFFLINE_URL = '/offline.html'
const MAX_STATIC_ENTRIES = 300

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL_CACHE, STATIC_CACHE]
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k.startsWith('app-') && !keep.includes(k)).map((k) => caches.delete(k)))
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable()
      await self.clients.claim()
    })(),
  )
})

async function trim(cache) {
  const keys = await cache.keys()
  const excess = keys.length - MAX_STATIC_ENTRIES
  for (let i = 0; i < excess; i++) await cache.delete(keys[i])
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse
          if (preloaded) return preloaded
          return await fetch(request)
        } catch {
          const offline = await caches.match(OFFLINE_URL, { cacheName: SHELL_CACHE })
          return offline || Response.error()
        }
      })(),
    )
    return
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE)
        const hit = await cache.match(request)
        if (hit) return hit
        const response = await fetch(request)
        if (response.ok && response.type === 'basic') {
          event.waitUntil(cache.put(request, response.clone()).then(() => trim(cache)))
        }
        return response
      })(),
    )
  }
})
