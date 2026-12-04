'use client'

import { useEffect } from 'react'

/**
 * Registers /sw.js in production builds (offline page + cached build assets). In development it removes any worker
 * left over from a production run on the same origin, so stale assets never shadow hot reloads.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((r) => r.unregister())))
        .catch(() => undefined)
      return
    }
    const register = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {
        // Unsupported or blocked (private mode, some in-app browsers). The site works the same without it.
      })
    }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])
  return null
}
