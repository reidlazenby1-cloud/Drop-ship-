/**
 * Membership plans. Prices live in Stripe (created by `npm run stripe:setup`) and are looked up by
 * these lookup keys, so you can change amounts in Stripe without redeploying. The defaults below are
 * what the setup script creates and what the paywall shows if Stripe isn't configured yet.
 *
 * Two tiers: Plus and Select. Lookup keys for Select start with "select_" (the database derives the
 * tier from that prefix). Each tier shows two plans up front, 1 month and 6 months (pre-selected);
 * the rest sit behind "All plans".
 */
export const PLAN_KEYS = [
  'premium_monthly',
  'premium_semiannual',
  'premium_quarterly',
  'premium_annual',
  'select_monthly',
  'select_semiannual',
] as const
export type PlanKey = (typeof PLAN_KEYS)[number]
export type Tier = 'plus' | 'select'

export const PLAN_DEFAULTS: Record<
  PlanKey,
  {
    tier: Tier
    label: string
    amountCents: number
    interval: 'month' | 'year'
    intervalCount: number
    badge: string | null
    /** Shown without opening "All plans". */
    featured: boolean
  }
> = {
  premium_monthly: {
    tier: 'plus',
    label: '1 month',
    amountCents: 1999,
    interval: 'month',
    intervalCount: 1,
    badge: null,
    featured: true,
  },
  premium_semiannual: {
    tier: 'plus',
    label: '6 months',
    amountCents: 7999,
    interval: 'month',
    intervalCount: 6,
    badge: 'Most popular',
    featured: true,
  },
  premium_quarterly: {
    tier: 'plus',
    label: '3 months',
    amountCents: 4497,
    interval: 'month',
    intervalCount: 3,
    badge: null,
    featured: false,
  },
  premium_annual: {
    tier: 'plus',
    label: '12 months',
    amountCents: 11988,
    interval: 'year',
    intervalCount: 1,
    badge: 'Best value',
    featured: false,
  },
  select_monthly: {
    tier: 'select',
    label: '1 month',
    amountCents: 3999,
    interval: 'month',
    intervalCount: 1,
    badge: null,
    featured: true,
  },
  select_semiannual: {
    tier: 'select',
    label: '6 months',
    amountCents: 15999,
    interval: 'month',
    intervalCount: 6,
    badge: 'Most popular',
    featured: true,
  },
}

export type Plan = {
  key: PlanKey
  tier: Tier
  label: string
  badge: string | null
  featured: boolean
  priceId: string | null
  amountCents: number
  currency: string
  interval: 'day' | 'week' | 'month' | 'year'
  intervalCount: number
  perMonthCents: number
  savingsPct: number
}

export function tierOfPlan(key: string | null | undefined): Tier | null {
  if (!key) return null
  return key.startsWith('select_') ? 'select' : 'plus'
}

export function monthsIn(interval: Plan['interval'], count: number) {
  if (interval === 'year') return 12 * count
  if (interval === 'month') return count
  if (interval === 'week') return (count * 12) / 52
  return (count * 12) / 365
}

export function formatMoney(cents: number, currency = 'usd') {
  return (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 ? 2 : 0,
  })
}

/** Adds the per-month price and the saving versus the same tier's monthly plan (rounded, never negative). */
export function withSavings(plans: Omit<Plan, 'perMonthCents' | 'savingsPct'>[]): Plan[] {
  return plans.map((p) => {
    const monthly = plans.find(
      (m) => m.tier === p.tier && monthsIn(m.interval, m.intervalCount) === 1 && m.currency === p.currency,
    )
    const base = monthly ? monthly.amountCents : null
    const perMonthCents = Math.round(p.amountCents / monthsIn(p.interval, p.intervalCount))
    const savingsPct =
      base && monthly && p.key !== monthly.key ? Math.max(0, Math.round((1 - perMonthCents / base) * 100)) : 0
    return { ...p, perMonthCents, savingsPct }
  })
}
