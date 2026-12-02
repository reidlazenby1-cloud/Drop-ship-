/**
 * Spotter Max plans. Prices live in Stripe (created by `npm run stripe:setup`) and are looked up by
 * these lookup keys, so you can change amounts in Stripe without redeploying. The defaults below are
 * what the setup script creates and what the paywall shows if Stripe isn't configured yet.
 */
export const PLAN_KEYS = ['spotter_max_monthly', 'spotter_max_quarterly', 'spotter_max_annual'] as const
export type PlanKey = (typeof PLAN_KEYS)[number]

export const PLAN_DEFAULTS: Record<
  PlanKey,
  { label: string; amountCents: number; interval: 'month' | 'year'; intervalCount: number; badge: string | null }
> = {
  spotter_max_monthly: { label: '1 month', amountCents: 1999, interval: 'month', intervalCount: 1, badge: null },
  spotter_max_quarterly: {
    label: '3 months',
    amountCents: 4497,
    interval: 'month',
    intervalCount: 3,
    badge: 'Most popular',
  },
  spotter_max_annual: {
    label: '12 months',
    amountCents: 11988,
    interval: 'year',
    intervalCount: 1,
    badge: 'Best value',
  },
}

export type Plan = {
  key: PlanKey
  label: string
  badge: string | null
  priceId: string | null
  amountCents: number
  currency: string
  interval: 'day' | 'week' | 'month' | 'year'
  intervalCount: number
  perMonthCents: number
  savingsPct: number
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

/** Adds the per-month price and the saving versus the monthly plan (rounded, never negative). */
export function withSavings(plans: Omit<Plan, 'perMonthCents' | 'savingsPct'>[]): Plan[] {
  const monthly = plans.find((p) => p.key === 'spotter_max_monthly')
  const base = monthly ? monthly.amountCents / monthsIn(monthly.interval, monthly.intervalCount) : null
  return plans.map((p) => {
    const perMonthCents = Math.round(p.amountCents / monthsIn(p.interval, p.intervalCount))
    const savingsPct =
      base && p.key !== 'spotter_max_monthly' ? Math.max(0, Math.round((1 - perMonthCents / base) * 100)) : 0
    return { ...p, perMonthCents, savingsPct }
  })
}
