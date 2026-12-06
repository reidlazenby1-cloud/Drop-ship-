import 'server-only'
import Stripe from 'stripe'
import { cacheLife, cacheTag } from 'next/cache'
import { optionalServerEnv } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'
import { PLAN_DEFAULTS, PLAN_KEYS, withSavings, type Plan, type PlanKey } from '@/config/plans'
import { PACK_DEFAULTS, PACK_KEYS, isPackKey, type Pack } from '@/config/packs'
import { brand } from '@/config/brand'

let stripe: Stripe | null = null

export function getStripe(): Stripe | null {
  const key = optionalServerEnv('STRIPE_SECRET_KEY')
  if (!key) return null
  stripe ??= new Stripe(key, { appInfo: { name: brand.name }, maxNetworkRetries: 2 })
  return stripe
}

export function isBillingConfigured() {
  return Boolean(optionalServerEnv('STRIPE_SECRET_KEY'))
}

/** Active premium prices from Stripe by lookup key (cached for an hour). Falls back to list prices if Stripe isn't reachable. */
export async function getPlans(): Promise<{ plans: Plan[]; live: boolean }> {
  'use cache'
  cacheTag('plans')
  const client = getStripe()
  if (client) {
    try {
      // The paywall waits on this, so fail fast and fall back instead of hanging on a Stripe outage.
      const { data } = await client.prices.list(
        { lookup_keys: [...PLAN_KEYS], active: true, limit: 20 },
        { timeout: 5000, maxNetworkRetries: 1 },
      )
      const plans = PLAN_KEYS.flatMap((key) => {
        const price = data.find((p) => p.lookup_key === key)
        if (!price?.unit_amount || !price.recurring) return []
        const recurring = price.recurring
        const interval = (['day', 'week', 'month', 'year'] as const).find((i) => i === recurring.interval)
        if (!interval) return []
        return [
          {
            key,
            tier: PLAN_DEFAULTS[key].tier,
            label: PLAN_DEFAULTS[key].label,
            badge: PLAN_DEFAULTS[key].badge,
            featured: PLAN_DEFAULTS[key].featured,
            priceId: price.id,
            amountCents: price.unit_amount,
            currency: price.currency,
            interval,
            intervalCount: price.recurring.interval_count,
          },
        ]
      })
      if (plans.length) {
        cacheLife('hours')
        return { plans: withSavings(plans), live: true }
      }
    } catch (error) {
      console.error('[billing] could not load prices:', error instanceof Error ? error.message : error)
    }
  }
  // Not configured, or Stripe hiccuped: show list prices and retry soon rather than in an hour.
  cacheLife('minutes')
  return {
    live: false,
    plans: withSavings(
      PLAN_KEYS.map((key) => ({
        key,
        tier: PLAN_DEFAULTS[key].tier,
        label: PLAN_DEFAULTS[key].label,
        badge: PLAN_DEFAULTS[key].badge,
        featured: PLAN_DEFAULTS[key].featured,
        priceId: null,
        amountCents: PLAN_DEFAULTS[key].amountCents,
        currency: 'usd',
        interval: PLAN_DEFAULTS[key].interval,
        intervalCount: PLAN_DEFAULTS[key].intervalCount,
      })),
    ),
  }
}

/** Star and boost packs from Stripe by lookup key (cached like plans), falling back to list prices. */
export async function getPacks(): Promise<{ packs: Pack[]; live: boolean }> {
  'use cache'
  cacheTag('plans')
  const toPack = (key: (typeof PACK_KEYS)[number], amountCents: number, currency: string, priceId: string | null) => {
    const d = PACK_DEFAULTS[key]
    return {
      key,
      kind: d.kind,
      quantity: d.quantity,
      badge: d.badge,
      priceId,
      amountCents,
      currency,
      eachCents: Math.round(amountCents / d.quantity),
    }
  }
  const client = getStripe()
  if (client) {
    try {
      const { data } = await client.prices.list(
        { lookup_keys: [...PACK_KEYS], active: true, limit: 20 },
        { timeout: 5000, maxNetworkRetries: 1 },
      )
      const packs = PACK_KEYS.flatMap((key) => {
        const price = data.find((p) => p.lookup_key === key)
        if (!price?.unit_amount || price.recurring) return []
        return [toPack(key, price.unit_amount, price.currency, price.id)]
      })
      if (packs.length) {
        cacheLife('hours')
        return { packs, live: true }
      }
    } catch (error) {
      console.error('[billing] could not load packs:', error instanceof Error ? error.message : error)
    }
  }
  cacheLife('minutes')
  return { live: false, packs: PACK_KEYS.map((key) => toPack(key, PACK_DEFAULTS[key].amountCents, 'usd', null)) }
}

/**
 * Credits a paid pack to the buyer. Keyed on the Checkout session, so the webhook (and its retries)
 * and the success page can all call it and the pack is granted exactly once.
 */
export async function grantPackFromSession(session: Stripe.Checkout.Session) {
  if (session.mode !== 'payment' || session.payment_status !== 'paid') return null
  const userId = session.client_reference_id ?? session.metadata?.user_id
  const pack = session.metadata?.pack
  if (!userId || !isPackKey(pack)) return null
  const { kind, quantity } = PACK_DEFAULTS[pack]
  const { data, error } = await createAdminClient().rpc('grant_credits', {
    p_user: userId,
    p_kind: kind,
    p_amount: quantity,
    p_ref: session.id,
  })
  if (error) throw error
  return { userId, pack, kind, quantity, ...(data as { granted: boolean; balance: number }) }
}

/** A refunded pack takes back whatever of it is still unspent. */
export async function reversePackForPaymentIntent(client: Stripe, paymentIntent: string) {
  const sessions = await client.checkout.sessions.list({ payment_intent: paymentIntent, limit: 1 })
  const session = sessions.data[0]
  if (!session || session.mode !== 'payment') return 0
  const { data, error } = await createAdminClient().rpc('reverse_credits', { p_ref: session.id })
  if (error) throw error
  return (data as number) ?? 0
}

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === 'string' && (PLAN_KEYS as readonly string[]).includes(value)
}

/** Returns the member's Stripe customer id, creating (and remembering) one if needed. */
export async function ensureCustomer(client: Stripe, userId: string, email: string | null): Promise<string> {
  const admin = createAdminClient()
  const { data: existing } = await admin
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (existing?.stripe_customer_id) return existing.stripe_customer_id
  const customer = await client.customers.create(
    { email: email ?? undefined, metadata: { user_id: userId } },
    { idempotencyKey: `customer:${userId}` },
  )
  await admin.rpc('set_stripe_customer', { p_user: userId, p_customer: customer.id })
  return customer.id
}

/** Mirrors a Stripe subscription into our database (idempotent; used by the webhook and the success page). */
export async function syncSubscription(sub: Stripe.Subscription) {
  const admin = createAdminClient()
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
  let userId = sub.metadata?.user_id || null
  if (!userId) {
    const { data } = await admin.rpc('user_for_stripe_customer', { p_customer: customerId })
    userId = (data as string | null) ?? null
  }
  if (!userId) throw new Error(`No member for Stripe customer ${customerId}`)
  const item = sub.items.data[0]
  const price = item?.price
  const iso = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : undefined)
  const { error } = await admin.rpc('upsert_subscription', {
    p_user: userId,
    p_customer: customerId,
    p_subscription: sub.id,
    p_status: sub.status,
    p_price: price?.id,
    p_plan: price?.lookup_key ?? undefined,
    p_amount_cents: price?.unit_amount ?? undefined,
    p_currency: price?.currency,
    p_interval: price?.recurring?.interval,
    p_interval_count: price?.recurring?.interval_count,
    p_period_end: iso(item?.current_period_end),
    p_cancel_at_period_end: sub.cancel_at_period_end,
    p_canceled_at: iso(sub.canceled_at),
  })
  if (error) throw error
  return userId
}

/** Used on account deletion: stop billing immediately so nobody pays for a deleted account. */
export async function cancelSubscriptionsForUser(userId: string) {
  const client = getStripe()
  if (!client) return
  const { data } = await createAdminClient()
    .from('subscriptions')
    .select('stripe_subscription_id, status')
    .eq('user_id', userId)
    .maybeSingle()
  if (data?.stripe_subscription_id && ['active', 'trialing', 'past_due', 'unpaid'].includes(data.status ?? '')) {
    try {
      await client.subscriptions.cancel(data.stripe_subscription_id)
    } catch (error) {
      console.error('[billing] failed to cancel subscription on delete', error)
    }
  }
}
