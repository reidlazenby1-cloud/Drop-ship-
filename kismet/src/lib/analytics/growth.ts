import { PACK_DEFAULTS, isPackKey, packLabel, type Pack, type PackKind } from '@/config/packs'

/**
 * Shapes and arithmetic for the Growth dashboard and the experiments page. The SQL RPCs
 * (admin_growth_*, admin_experiments) do the counting; this file turns counts into rates, money and
 * significance, and is shared by server pages and client charts. Pure: no I/O.
 */

// ---------------------------------------------------------------------------------------------------
// Range
// ---------------------------------------------------------------------------------------------------

export const GROWTH_PRESETS = [7, 30, 90, 180] as const
export const GROWTH_DEFAULT_DAYS = 90

export type GrowthRange = { days: number; from: string; to: string }

function isoDay(date: Date) {
  return date.toISOString().slice(0, 10)
}

/** The last `days` UTC days, today included, as the RPCs expect them (inclusive ISO dates). */
export function growthRange(param: unknown, now: Date = new Date()): GrowthRange {
  const requested = Number(Array.isArray(param) ? param[0] : param)
  const days = (GROWTH_PRESETS as readonly number[]).includes(requested) ? requested : GROWTH_DEFAULT_DAYS
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const from = new Date(to.getTime() - (days - 1) * 86_400_000)
  return { days, from: isoDay(from), to: isoDay(to) }
}

// ---------------------------------------------------------------------------------------------------
// RPC payloads
// ---------------------------------------------------------------------------------------------------

export type NorthStarCounts = {
  signups: number
  onboarded: number
  /** Onboarded at least 72 hours ago: their window is over. */
  eligible: number
  /** Eligible and matched within 72 hours of onboarding. */
  activated: number
  /** Onboarded less than 72 hours ago. */
  pending: number
}
export type NorthStar = {
  weeks: (NorthStarCounts & { week: string })[]
  totals: NorthStarCounts & { median_hours: number | null }
}

export const FUNNEL_STEPS = [
  { key: 'signup', label: 'Signed up' },
  { key: 'onboarded', label: 'Finished onboarding' },
  { key: 'photos', label: '4+ photos' },
  { key: 'liked', label: 'Sent a like' },
  { key: 'matched', label: 'Matched' },
  { key: 'messaged', label: 'Sent a message' },
  { key: 'replied', label: 'Got a reply' },
  { key: 'conversation', label: '10-message conversation' },
] as const
export type FunnelKey = (typeof FUNNEL_STEPS)[number]['key']
export type Funnel = {
  signups: number
  /** count: reached this step and every one before it. reached: this step on its own. */
  steps: { key: FunnelKey; count: number; reached: number }[]
}

export type Marketplace = {
  liquidity: { day: string; active: number; liked: number }[]
  fairness: {
    start: string
    end: string
    receivers: number
    likes: number
    gini: number | null
    top10_share: number | null
  }[]
}

export type RetentionCounts = {
  size: number
  d1_eligible: number
  d1: number
  d7_eligible: number
  d7: number
  d30_eligible: number
  d30: number
}
export type Retention = { cohorts: (RetentionCounts & { week: string })[]; totals: RetentionCounts }

export type TierKey = 'plus' | 'select'
export type Revenue = {
  mrr: { tier: TierKey; mrr_cents: number; canceling_mrr_cents: number; subscribers: number; trialing: number }[]
  packs: { kind: PackKind; quantity: number; purchases: number; buyers: number }[]
  payers: number
  subscription_payers: number
  pack_buyers: number
  active_members: number
  lifecycle: {
    tier: TierKey
    started: number
    changed_in: number
    canceled: number
    involuntary: number
    resumed: number
    ended: number
  }[]
}

export type PaywallRow = { reason: string; views: number; viewers: number; checkouts: number; purchases: number }

export type ExperimentResult = { variant: string; exposed: number; matched: number; purchased: number }
export type Experiment = {
  name: string
  variants: string[]
  active: boolean
  notes: string | null
  created_at: string
  updated_at: string
  first_exposure_at: string | null
  results: ExperimentResult[]
}

// ---------------------------------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------------------------------

/** numerator / denominator, or null when there's nothing to divide by. */
export function rate(numerator: number, denominator: number): number | null {
  return denominator > 0 ? numerator / denominator : null
}

/** 0.4567 → "45.7%" (digits) ; null → "–". Whole numbers drop the decimal: 0.5 → "50%". */
export function percent(value: number | null, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '–'
  const scaled = value * 100
  const rounded = Number(scaled.toFixed(digits))
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(digits)}%`
}

export function money(cents: number, options: { exact?: boolean } = {}): string {
  return (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: options.exact ? 2 : 0,
    maximumFractionDigits: options.exact ? 2 : 0,
  })
}

const WEEK_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** "2026-11-30" → "Nov 30". */
export function shortDay(iso: string): string {
  return WEEK_FORMAT.format(new Date(`${iso}T00:00:00Z`))
}

// ---------------------------------------------------------------------------------------------------
// Derived views
// ---------------------------------------------------------------------------------------------------

export type FunnelRow = {
  key: FunnelKey
  label: string
  count: number
  reached: number
  /** Share of sign-ups that made it this far (strict). */
  ofSignups: number | null
  /** Share of the previous step's members that made this step (strict). Null for the first step. */
  fromPrevious: number | null
}

export function funnelRows(funnel: Funnel): FunnelRow[] {
  return FUNNEL_STEPS.map(({ key, label }, i) => {
    const step = funnel.steps.find((s) => s.key === key) ?? { key, count: 0, reached: 0 }
    const previous = i > 0 ? funnel.steps.find((s) => s.key === FUNNEL_STEPS[i - 1]!.key) : undefined
    return {
      key,
      label,
      count: step.count,
      reached: step.reached,
      ofSignups: rate(step.count, funnel.signups),
      fromPrevious: previous ? rate(step.count, previous.count) : null,
    }
  })
}

/** Pooled liquidity for the range: of member-days with a visit, the share that received a like. */
export function liquiditySummary(marketplace: Marketplace) {
  const active = marketplace.liquidity.reduce((s, d) => s + d.active, 0)
  const liked = marketplace.liquidity.reduce((s, d) => s + d.liked, 0)
  return { active, liked, rate: rate(liked, active) }
}

export type RevenueSummary = {
  mrrCents: number
  cancelingMrrCents: number
  subscribers: number
  trialing: number
  byTier: { tier: TierKey; label: string; mrrCents: number; subscribers: number }[]
  packs: { key: string; label: string; purchases: number; buyers: number; revenueCents: number }[]
  packRevenueCents: number
  payers: number
  /** Payers over members active in the range. */
  payerRate: number | null
  /** Average revenue per paying member, per 30 days: MRR plus pack revenue normalized to 30 days. */
  arppuCents: number | null
}

export const TIER_LABELS: Record<TierKey, string> = { plus: 'Plus', select: 'Select' }

/**
 * Prices pack purchases with the live catalog (falling back to list prices for a pack that has left
 * it) and combines them with MRR. `rangeDays` normalizes pack revenue to a 30-day month for ARPPU.
 */
export function revenueSummary(revenue: Revenue, catalog: Pack[], rangeDays: number): RevenueSummary {
  const byTier = revenue.mrr.map((t) => ({
    tier: t.tier,
    label: TIER_LABELS[t.tier],
    mrrCents: t.mrr_cents,
    subscribers: t.subscribers,
  }))
  const mrrCents = byTier.reduce((s, t) => s + t.mrrCents, 0)
  const packs = revenue.packs.map((p) => {
    const key = `${p.kind === 'star' ? 'stars' : 'boosts'}_${p.quantity}`
    const price =
      catalog.find((c) => c.key === key)?.amountCents ?? (isPackKey(key) ? PACK_DEFAULTS[key].amountCents : 0)
    return {
      key,
      label: packLabel(p.kind, p.quantity),
      purchases: p.purchases,
      buyers: p.buyers,
      revenueCents: p.purchases * price,
    }
  })
  const packRevenueCents = packs.reduce((s, p) => s + p.revenueCents, 0)
  const monthlyCents = mrrCents + (packRevenueCents * 30) / Math.max(rangeDays, 1)
  return {
    mrrCents,
    cancelingMrrCents: revenue.mrr.reduce((s, t) => s + t.canceling_mrr_cents, 0),
    subscribers: revenue.mrr.reduce((s, t) => s + t.subscribers, 0),
    trialing: revenue.mrr.reduce((s, t) => s + t.trialing, 0),
    byTier,
    packs,
    packRevenueCents,
    payers: revenue.payers,
    payerRate: rate(revenue.payers, revenue.active_members),
    arppuCents: revenue.payers > 0 ? Math.round(monthlyCents / revenue.payers) : null,
  }
}

export const PAYWALL_REASON_LABELS: Record<string, string> = {
  likes: 'Out of likes',
  superlikes: 'Out of stars',
  rewind: 'Rewind',
  boost: 'Boost',
  filters: 'Advanced filters',
  'likes-you': 'Likes you',
  picks: 'Daily picks',
  select: 'Select upsell',
  premium: 'Premium page',
  direct: 'No paywall view',
  unknown: 'Unknown',
}

// ---------------------------------------------------------------------------------------------------
// Experiment statistics
// ---------------------------------------------------------------------------------------------------

/** Error function, Abramowitz & Stegun 7.1.26 (absolute error under 1.5e-7). */
function erf(x: number) {
  const sign = Math.sign(x)
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return sign * y
}

export function normalCdf(z: number) {
  return 0.5 * (1 + erf(z / Math.SQRT2))
}

export type Comparison = { lift: number; z: number; p: number }

/**
 * Two-proportion z-test (pooled), variant against control. `lift` is the absolute difference in rates;
 * `p` is two-sided. Null when either group is empty or the outcome never (or always) happened.
 */
export function compareProportions(
  control: { successes: number; trials: number },
  variant: { successes: number; trials: number },
): Comparison | null {
  if (control.trials <= 0 || variant.trials <= 0) return null
  const p1 = control.successes / control.trials
  const p2 = variant.successes / variant.trials
  const pooled = (control.successes + variant.successes) / (control.trials + variant.trials)
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / control.trials + 1 / variant.trials))
  if (!(se > 0)) return null
  const z = (p2 - p1) / se
  return { lift: p2 - p1, z, p: 2 * (1 - normalCdf(Math.abs(z))) }
}

// Chi-square critical values at p = 0.001 for 1–5 degrees of freedom (experiments have 2–6 variants).
const CHI_SQUARE_001 = [10.828, 13.816, 16.266, 18.467, 20.515]

/**
 * Sample ratio mismatch: exposures should split evenly across variants. A chi-square goodness-of-fit
 * test at p < 0.001 (the usual SRM threshold) flags a broken assignment or logging path, which makes
 * the results untrustworthy. Needs at least 100 exposures to say anything.
 */
export function sampleRatioMismatch(counts: number[]): { chiSquare: number; mismatch: boolean } | null {
  const total = counts.reduce((s, n) => s + n, 0)
  const critical = CHI_SQUARE_001[counts.length - 2]
  if (total < 100 || critical === undefined) return null
  const expected = total / counts.length
  const chiSquare = counts.reduce((s, n) => s + (n - expected) ** 2 / expected, 0)
  return { chiSquare, mismatch: chiSquare > critical }
}
