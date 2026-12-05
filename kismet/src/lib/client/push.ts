'use client'

import { useCallback, useEffect, useState } from 'react'
import { publicEnv } from '@/lib/env'

/**
 * Web push on this device.
 *
 *   unsupported   the browser can't do web push (or push isn't configured on the server)
 *   needs-install iPhone/iPad Safari: push only works once Kismet is added to the Home Screen
 *   blocked       the member said "Don't allow"; only the browser's site settings can undo it
 *   off / on      permission is available; whether this device is subscribed
 */
export type PushState = 'loading' | 'unsupported' | 'needs-install' | 'blocked' | 'off' | 'on'

function isIos() {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function pushSupported() {
  return (
    Boolean(publicEnv.vapidPublicKey) &&
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

function base64UrlToBytes(value: string) {
  const padded = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

async function registration() {
  // The worker registers on load in production; wait for it (it may still be installing).
  const existing = await navigator.serviceWorker.getRegistration('/')
  if (existing) return existing
  await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
  return navigator.serviceWorker.ready
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration('/')
  return reg ? reg.pushManager.getSubscription() : null
}

async function saveSubscription(subscription: PushSubscription) {
  const response = await fetch('/api/push/subscription', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subscription.toJSON()),
  })
  if (!response.ok) throw new Error('push_save_failed')
}

export async function detectPushState(): Promise<PushState> {
  if (!pushSupported()) {
    if (typeof window !== 'undefined' && publicEnv.vapidPublicKey && isIos() && !isStandalone()) return 'needs-install'
    return 'unsupported'
  }
  if (isIos() && !isStandalone()) return 'needs-install'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted') return 'off'
  return (await currentSubscription()) ? 'on' : 'off'
}

/** Asks for permission (must run from a tap) and subscribes this device. Returns the new state. */
export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return detectPushState()
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off'
  const reg = await registration()
  const subscription =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(publicEnv.vapidPublicKey),
    }))
  await saveSubscription(subscription)
  return 'on'
}

/** Stops pushes to this device for this account. Keeps the browser permission. */
export async function disablePush({ keepBrowserSubscription = false } = {}): Promise<PushState> {
  if (!pushSupported()) return detectPushState()
  const subscription = await currentSubscription()
  if (subscription) {
    await fetch('/api/push/subscription', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
      keepalive: true,
    }).catch(() => undefined)
    if (!keepBrowserSubscription) await subscription.unsubscribe().catch(() => false)
  }
  return detectPushState()
}

/**
 * Re-attaches an existing subscription to whoever is signed in now. Runs once per tab session, so a
 * shared device follows the latest account and rotated keys get picked up.
 */
export async function syncPushSubscription() {
  if (!pushSupported() || Notification.permission !== 'granted') return
  if (sessionStorage.getItem('kismet:push-synced')) return
  const subscription = await currentSubscription()
  if (!subscription) return
  await saveSubscription(subscription)
  sessionStorage.setItem('kismet:push-synced', '1')
}

export function usePushState() {
  const [state, setState] = useState<PushState>('loading')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    void detectPushState().then((s) => {
      if (!cancelled) setState(s)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const run = useCallback(async (action: () => Promise<PushState>) => {
    setBusy(true)
    try {
      const next = await action()
      setState(next)
      return next
    } finally {
      setBusy(false)
    }
  }, [])

  return {
    state,
    busy,
    enable: () => run(enablePush),
    disable: () => run(() => disablePush()),
  }
}
