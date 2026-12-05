'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Registers /sw.js in production builds (offline page, cached build assets, web push). In development it
 * removes any worker left over from a production run on the same origin, so stale assets never shadow
 * hot reloads. Also follows notification taps: the worker asks an open tab to navigate instead of
 * opening a second window.
 */
export function ServiceWorker() {
  const router = useRouter()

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

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: unknown } | null
      if (data?.type !== 'kismet:navigate' || typeof data.url !== 'string') return
      // Same-origin paths only.
      if (data.url.startsWith('/') && !data.url.startsWith('//')) router.push(data.url)
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [router])

  return null
}
