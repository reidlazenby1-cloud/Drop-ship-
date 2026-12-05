/*
 * Service worker: offline fallback page, a cache for immutable build assets, and web push.
 *
 * - Pages always come from the network (they're personal and change constantly). If the network is gone,
 *   an offline page is shown instead of the browser's error screen.
 * - Hashed build assets (/_next/static) are immutable, so they're served cache-first for fast repeat loads.
 * - Nothing else is cached: no API responses, no photos, no messages. Private data never touches Cache Storage.
 * - Push: shows match, message, like and star notifications sent by /api/push/dispatch, and sets the app badge.
 */
const VERSION = 'v2'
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

// ── Web push ────────────────────────────────────────────────────────────────────────────────────

const APP_ICON = '/icons/icon-192.png'
const BADGE_ICON = '/icons/badge-96.png'

// Safari revokes push permission if a push doesn't show a notification, so Apple browsers always show one.
const isAppleWebKit = /iPhone|iPad|Macintosh/.test(self.navigator.userAgent) && !/Chrome|CriOS|Firefox|FxiOS|Edg/.test(self.navigator.userAgent)

function samePath(clientUrl, path) {
  try {
    return new URL(clientUrl).pathname === new URL(path, self.location.origin).pathname
  } catch {
    return false
  }
}

async function setBadge(count) {
  if (typeof count !== 'number' || !self.navigator.setAppBadge) return
  try {
    if (count > 0) await self.navigator.setAppBadge(count)
    else await self.navigator.clearAppBadge()
  } catch {
    // Badging unsupported or not allowed; nothing to do.
  }
}

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'Kismet', body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    (async () => {
      await setBadge(data.badge)
      const url = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/discover'
      // Already looking at this chat: the app shows the message itself.
      if (!isAppleWebKit) {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
        if (windows.some((c) => c.visibilityState === 'visible' && c.focused && samePath(c.url, url))) return
      }
      await self.registration.showNotification(data.title || 'Kismet', {
        body: data.body || '',
        icon: data.icon || APP_ICON,
        badge: BADGE_ICON,
        tag: data.tag || undefined,
        renotify: Boolean(data.tag),
        timestamp: Date.now(),
        data: { url },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/discover', self.location.origin)
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = windows.find((c) => new URL(c.url).origin === self.location.origin)
      if (client) {
        await client.focus()
        // The app listens for this and navigates client-side (keeps state, no full reload).
        client.postMessage({ type: 'kismet:navigate', url: url.pathname + url.search })
        return
      }
      await self.clients.openWindow(url.href)
    })(),
  )
})

// The browser rotated the subscription (expiry, key change). Re-register it for whoever is signed in.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const options = event.oldSubscription?.options
      const subscription =
        event.newSubscription ||
        (options ? await self.registration.pushManager.subscribe(options).catch(() => null) : null)
      if (!subscription) return
      await fetch('/api/push/subscription', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      }).catch(() => undefined)
    })(),
  )
})
