/**
 * One-time packs of stars and boosts, sold through Stripe Checkout and credited to the member's
 * ledger by the webhook. Prices live in Stripe under these lookup keys (`npm run stripe:setup`).
 * The quantity granted always comes from this file, never from the client.
 */
export const PACK_KEYS = ['stars_3', 'stars_12', 'stars_30', 'boosts_1', 'boosts_3', 'boosts_10'] as const
export type PackKey = (typeof PACK_KEYS)[number]
export type PackKind = 'star' | 'boost'

export const PACK_DEFAULTS: Record<
  PackKey,
  { kind: PackKind; quantity: number; amountCents: number; badge: string | null }
> = {
  stars_3: { kind: 'star', quantity: 3, amountCents: 499, badge: null },
  stars_12: { kind: 'star', quantity: 12, amountCents: 1499, badge: 'Popular' },
  stars_30: { kind: 'star', quantity: 30, amountCents: 2999, badge: 'Best value' },
  boosts_1: { kind: 'boost', quantity: 1, amountCents: 399, badge: null },
  boosts_3: { kind: 'boost', quantity: 3, amountCents: 999, badge: 'Popular' },
  boosts_10: { kind: 'boost', quantity: 10, amountCents: 2499, badge: 'Best value' },
}

export type Pack = {
  key: PackKey
  kind: PackKind
  quantity: number
  badge: string | null
  priceId: string | null
  amountCents: number
  currency: string
  /** Price of one star or boost in this pack. */
  eachCents: number
}

export function isPackKey(value: unknown): value is PackKey {
  return typeof value === 'string' && (PACK_KEYS as readonly string[]).includes(value)
}

export function packLabel(kind: PackKind, quantity: number) {
  return `${quantity} ${kind === 'star' ? 'star' : 'boost'}${quantity === 1 ? '' : 's'}`
}
