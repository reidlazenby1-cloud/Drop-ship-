import { z } from 'zod'
import { PLAN_KEYS } from '@/config/plans'
import { PACK_KEYS } from '@/config/packs'
import { EVENT_LIMITS, PAYWALL_REASONS } from './constants'

export { EVENT_LIMITS, PAYWALL_REASONS }

/**
 * The client event allowlist. POST /api/events accepts these names with exactly these props and
 * nothing else; everything else the dashboard needs is recorded server-side (database triggers and
 * route handlers), where it can't be faked. Adding an event means adding it here, with a schema.
 * Server code only: the browser imports types from here and constants from ./constants.
 */

const reason = z.enum(PAYWALL_REASONS)
const tier = z.enum(['free', 'plus', 'select'])
const plan = z.enum(PLAN_KEYS)
const pack = z.enum(PACK_KEYS)

export const CLIENT_EVENT_SCHEMAS = {
  /** A paywall became visible (the sheet opened, or the /premium page loaded). */
  paywall_view: z.strictObject({ reason, tier }),
  /** The paywall's main call to action was tapped ("See plans" / "See Select"). */
  paywall_cta: z.strictObject({ reason, upsell: z.enum(['plus', 'select']) }),
  /** A plan was picked on the /premium page (only when the member changes the default). */
  plan_selected: z.strictObject({ plan }),
  /** A checkout form was submitted. The server records its own checkout_start once Stripe answers. */
  checkout_start: z.union([z.strictObject({ plan }), z.strictObject({ pack })]),
  /** A star or boost pack was tapped. */
  pack_click: z.strictObject({ pack, reason }),
  /** The install prompt (or the iOS "Add to Home Screen" sheet) was shown or answered. */
  install_prompt: z.strictObject({
    platform: z.enum(['ios', 'android', 'desktop']),
    outcome: z.enum(['shown', 'accepted', 'dismissed']),
  }),
  /** The notification permission prompt was shown or answered. */
  push_prompt: z.strictObject({ outcome: z.enum(['shown', 'granted', 'denied', 'dismissed']) }),
} as const

export type ClientEventName = keyof typeof CLIENT_EVENT_SCHEMAS
export type ClientEventProps<N extends ClientEventName> = z.infer<(typeof CLIENT_EVENT_SCHEMAS)[N]>
export type ClientEvent = { [N in ClientEventName]: { name: N; props: ClientEventProps<N> } }[ClientEventName]

export const CLIENT_EVENT_NAMES = Object.keys(CLIENT_EVENT_SCHEMAS) as ClientEventName[]

export function isClientEventName(value: unknown): value is ClientEventName {
  return typeof value === 'string' && Object.hasOwn(CLIENT_EVENT_SCHEMAS, value)
}

const envelope = z.strictObject({
  events: z
    .array(z.strictObject({ name: z.string().max(48), props: z.unknown().optional() }))
    .min(1)
    .max(EVENT_LIMITS.batch),
})

export type ParseResult = { ok: true; events: ClientEvent[] } | { ok: false; error: string }

/** Validates a request body ({ events: [{ name, props }] }) against the allowlist. All or nothing. */
export function parseClientEvents(body: unknown): ParseResult {
  const parsed = envelope.safeParse(body)
  if (!parsed.success) return { ok: false, error: 'invalid_body' }
  const events: ClientEvent[] = []
  for (const [i, event] of parsed.data.events.entries()) {
    if (!isClientEventName(event.name)) return { ok: false, error: `unknown_event:${i}` }
    const props = CLIENT_EVENT_SCHEMAS[event.name].safeParse(event.props ?? {})
    if (!props.success) return { ok: false, error: `invalid_props:${i}` }
    events.push({ name: event.name, props: props.data } as ClientEvent)
  }
  return { ok: true, events }
}

/**
 * Cross-site request guard for cookie-authenticated beacons. Browsers send Origin on every POST (fetch
 * and sendBeacon alike) and Sec-Fetch-Site on modern engines; either one pointing elsewhere is refused.
 */
export function isSameOriginRequest(headers: Headers, requestUrl: string, siteUrl: string): boolean {
  const site = headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return false
  const origin = headers.get('origin')
  if (!origin) return true
  try {
    return origin === new URL(requestUrl).origin || origin === new URL(siteUrl).origin
  } catch {
    return false
  }
}
