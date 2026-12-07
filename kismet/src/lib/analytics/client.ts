import { EVENT_LIMITS } from './constants'
import type { ClientEvent, ClientEventName, ClientEventProps } from './events'

/**
 * Browser side of the event log. Events queue for a moment and go out in one beacon, so a burst of
 * taps is one request; a pending batch is flushed when the page is hidden or unloads (sendBeacon
 * survives navigation, which matters for checkout forms that leave the site). Fire-and-forget: a
 * failure here never surfaces to the member.
 */
const ENDPOINT = '/api/events'
const DELAY_MS = 1500

const queue: ClientEvent[] = []
let timer: ReturnType<typeof setTimeout> | null = null
let listening = false

function send(batch: ClientEvent[]) {
  const body = JSON.stringify({ events: batch })
  try {
    if (typeof navigator.sendBeacon === 'function') {
      if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))) return
    }
  } catch {
    // Fall through to fetch.
  }
  void fetch(ENDPOINT, {
    method: 'POST',
    body,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    keepalive: true,
  }).catch(() => undefined)
}

/** Sends everything queued now. */
export function flushEvents() {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  while (queue.length) send(queue.splice(0, EVENT_LIMITS.batch))
}

function listen() {
  if (listening || typeof window === 'undefined') return
  listening = true
  window.addEventListener('pagehide', flushEvents)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushEvents()
  })
}

/**
 * Records an allowlisted client event for the signed-in member. Pass `{ now: true }` right before
 * the page navigates away (form submits) so the event isn't left in the queue.
 */
export function track<N extends ClientEventName>(name: N, props: ClientEventProps<N>, options?: { now?: boolean }) {
  if (typeof window === 'undefined') return
  listen()
  queue.push({ name, props } as ClientEvent)
  if (options?.now || queue.length >= EVENT_LIMITS.batch) {
    flushEvents()
    return
  }
  timer ??= setTimeout(flushEvents, DELAY_MS)
}
