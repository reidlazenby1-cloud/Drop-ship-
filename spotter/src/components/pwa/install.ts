'use client'

import { useSyncExternalStore } from 'react'

/**
 * Install support for the PWA.
 * - Chrome, Edge and Samsung Internet fire `beforeinstallprompt`; we hold on to it and show our own button.
 * - iOS has no prompt API, so we show the two-tap Share > Add to Home Screen steps instead.
 */
export type InstallState = 'installed' | 'available' | 'ios' | 'unsupported'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

declare global {
  interface Window {
    __appInstall?: BeforeInstallPromptEvent | null
  }
}

const CHANGE = 'app:install'
const DISMISSED_KEY = 'app:install-dismissed-at'
const SNOOZE_MS = 21 * 24 * 60 * 60 * 1000

/**
 * Inlined in the root layout so the event is caught even if it fires before React hydrates. Holding the event also
 * stops Chrome's own mini-infobar, so people see our prompt at a better moment instead of on first page load.
 */
export const INSTALL_CAPTURE_SCRIPT = `(function(){var d=function(){window.dispatchEvent(new Event('${CHANGE}'))};window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__appInstall=e;d()});window.addEventListener('appinstalled',function(){window.__appInstall=null;d()})})()`

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIos() {
  const ua = navigator.userAgent
  // iPadOS reports a desktop Mac user agent; touch support gives it away.
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

function getState(): InstallState {
  if (isStandalone()) return 'installed'
  if (window.__appInstall) return 'available'
  if (isIos()) return 'ios'
  return 'unsupported'
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia('(display-mode: standalone)')
  window.addEventListener(CHANGE, onChange)
  window.addEventListener('storage', onChange)
  media.addEventListener('change', onChange)
  return () => {
    window.removeEventListener(CHANGE, onChange)
    window.removeEventListener('storage', onChange)
    media.removeEventListener('change', onChange)
  }
}

/** 'unsupported' on the server and during hydration, the real state right after. */
export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, getState, () => 'unsupported')
}

function isSnoozed() {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY))
    return Number.isFinite(at) && Date.now() - at < SNOOZE_MS
  } catch {
    return false
  }
}

/** Whether the in-app install card was dismissed recently (it comes back after three weeks). */
export function useInstallSnoozed(): boolean {
  return useSyncExternalStore(subscribe, isSnoozed, () => true)
}

export function snoozeInstall() {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()))
  } catch {
    // Private mode: the card simply comes back next visit.
  }
  window.dispatchEvent(new Event(CHANGE))
}

/** Opens the browser's install dialog. Resolves true if the person installed. */
export async function promptInstall(): Promise<boolean> {
  const event = window.__appInstall
  if (!event) return false
  // A captured prompt can only be used once.
  window.__appInstall = null
  await event.prompt()
  const { outcome } = await event.userChoice
  window.dispatchEvent(new Event(CHANGE))
  return outcome === 'accepted'
}
