import type { PaywallReason } from '@/components/premium/paywall-sheet'

/**
 * Analytics constants shared by the browser and the server. Kept free of the validation library so
 * client components can import them without shipping the schemas.
 */

/** Where a paywall was shown: every reason the paywall sheet opens with, plus the /premium page itself. */
export const PAYWALL_REASONS = [
  'likes',
  'superlikes',
  'rewind',
  'boost',
  'filters',
  'likes-you',
  'picks',
  'select',
  'premium',
] as const
export type PaywallViewReason = (typeof PAYWALL_REASONS)[number]

// Compile-time guard: a new reason in the paywall sheet must be added above.
type MissingReasons = Exclude<PaywallReason, PaywallViewReason>
const allReasonsListed: [MissingReasons] extends [never] ? true : MissingReasons = true
void allReasonsListed

export function isPaywallReason(value: unknown): value is PaywallViewReason {
  return typeof value === 'string' && (PAYWALL_REASONS as readonly string[]).includes(value)
}

/** Limits shared by the browser queue, the route and the database function (which enforces its own). */
export const EVENT_LIMITS = {
  /** Events per request. */
  batch: 20,
  /** Request body, in bytes. */
  bodyBytes: 8 * 1024,
} as const
