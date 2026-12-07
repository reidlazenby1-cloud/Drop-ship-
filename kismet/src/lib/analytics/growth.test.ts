import { describe, expect, it } from 'vitest'
import type { Pack } from '@/config/packs'
import {
  compareProportions,
  funnelRows,
  growthRange,
  liquiditySummary,
  money,
  normalCdf,
  percent,
  revenueSummary,
  sampleRatioMismatch,
  type Funnel,
  type Revenue,
} from './growth'

describe('growthRange', () => {
  const now = new Date('2026-12-06T23:30:00Z')

  it('covers the last N UTC days, today included', () => {
    expect(growthRange('30', now)).toEqual({ days: 30, from: '2026-11-07', to: '2026-12-06' })
    expect(growthRange('7', now)).toEqual({ days: 7, from: '2026-11-30', to: '2026-12-06' })
  })

  it('falls back to 90 days for anything that is not a preset', () => {
    expect(growthRange(undefined, now)).toEqual({ days: 90, from: '2026-09-08', to: '2026-12-06' })
    expect(growthRange('45', now).days).toBe(90)
    expect(growthRange('-1', now).days).toBe(90)
    expect(growthRange('1e9', now).days).toBe(90)
  })

  it('takes the first value of a repeated search param', () => {
    expect(growthRange(['180', '7'], now).days).toBe(180)
  })

  it('uses the UTC day even when the local day differs', () => {
    expect(growthRange('7', new Date('2026-12-07T00:30:00+02:00')).to).toBe('2026-12-06')
  })
})

describe('formatting', () => {
  it('formats rates as percentages, with a dash for undefined rates', () => {
    expect(percent(0.4567)).toBe('45.7%')
    expect(percent(0.5)).toBe('50%')
    expect(percent(1 / 3, 0)).toBe('33%')
    expect(percent(0)).toBe('0%')
    expect(percent(null)).toBe('–')
    expect(percent(Number.NaN)).toBe('–')
  })

  it('formats cents as dollars', () => {
    expect(money(549_800)).toBe('$5,498')
    expect(money(3165, { exact: true })).toBe('$31.65')
  })
})

describe('funnelRows', () => {
  // The fixture from supabase/tests/database/09_analytics.test.sql.
  const funnel: Funnel = {
    signups: 5,
    steps: [
      { key: 'signup', count: 5, reached: 5 },
      { key: 'onboarded', count: 4, reached: 4 },
      { key: 'photos', count: 2, reached: 2 },
      { key: 'liked', count: 2, reached: 4 },
      { key: 'matched', count: 2, reached: 4 },
      { key: 'messaged', count: 1, reached: 2 },
      { key: 'replied', count: 1, reached: 2 },
      { key: 'conversation', count: 1, reached: 2 },
    ],
  }

  it('labels every step in order with its share of sign-ups and step conversion', () => {
    const rows = funnelRows(funnel)
    expect(rows.map((r) => r.key)).toEqual([
      'signup',
      'onboarded',
      'photos',
      'liked',
      'matched',
      'messaged',
      'replied',
      'conversation',
    ])
    expect(rows[0]).toMatchObject({ label: 'Signed up', ofSignups: 1, fromPrevious: null })
    expect(rows[2]).toMatchObject({ label: '4+ photos', count: 2, ofSignups: 0.4, fromPrevious: 0.5 })
    expect(rows[5]).toMatchObject({ count: 1, reached: 2, ofSignups: 0.2, fromPrevious: 0.5 })
  })

  it('handles an empty range without dividing by zero', () => {
    const rows = funnelRows({ signups: 0, steps: [] })
    expect(rows).toHaveLength(8)
    expect(rows.every((r) => r.count === 0 && r.ofSignups === null)).toBe(true)
    expect(rows[1]!.fromPrevious).toBeNull()
  })
})

describe('liquiditySummary', () => {
  it('pools member-days across the range', () => {
    expect(
      liquiditySummary({
        liquidity: [
          { day: '2021-03-01', active: 4, liked: 1 },
          { day: '2021-03-02', active: 6, liked: 3 },
          { day: '2021-03-03', active: 0, liked: 0 },
        ],
        fairness: [],
      }),
    ).toEqual({ active: 10, liked: 4, rate: 0.4 })
  })
})

describe('revenueSummary', () => {
  const revenue: Revenue = {
    mrr: [
      { tier: 'plus', mrr_cents: 1499, canceling_mrr_cents: 999, subscribers: 2, trialing: 1 },
      { tier: 'select', mrr_cents: 3999, canceling_mrr_cents: 0, subscribers: 1, trialing: 0 },
    ],
    packs: [
      { kind: 'star', quantity: 12, purchases: 2, buyers: 2 },
      { kind: 'boost', quantity: 3, purchases: 1, buyers: 1 },
    ],
    payers: 3,
    subscription_payers: 2,
    pack_buyers: 2,
    active_members: 10,
    lifecycle: [],
  }
  const catalog = [{ key: 'stars_12', amountCents: 1599 }] as Pack[]

  it('prices packs from the live catalog, falling back to list prices', () => {
    const summary = revenueSummary(revenue, catalog, 30)
    expect(summary.packs).toEqual([
      { key: 'stars_12', label: '12 stars', purchases: 2, buyers: 2, revenueCents: 3198 },
      { key: 'boosts_3', label: '3 boosts', purchases: 1, buyers: 1, revenueCents: 999 },
    ])
    expect(summary.packRevenueCents).toBe(4197)
  })

  it('sums MRR by tier and derives payer share and monthly ARPPU', () => {
    const summary = revenueSummary(revenue, catalog, 30)
    expect(summary.mrrCents).toBe(5498)
    expect(summary.cancelingMrrCents).toBe(999)
    expect(summary.subscribers).toBe(3)
    expect(summary.trialing).toBe(1)
    expect(summary.byTier.map((t) => [t.label, t.mrrCents])).toEqual([
      ['Plus', 1499],
      ['Select', 3999],
    ])
    expect(summary.payerRate).toBe(0.3)
    // (5498 + 4197) / 3
    expect(summary.arppuCents).toBe(3232)
  })

  it('normalizes pack revenue to 30 days for ARPPU over longer ranges', () => {
    // (5498 + 4197 * 30 / 90) / 3
    expect(revenueSummary(revenue, catalog, 90).arppuCents).toBe(Math.round((5498 + 1399) / 3))
  })

  it('has no ARPPU or payer share without payers or active members', () => {
    const summary = revenueSummary({ ...revenue, mrr: [], packs: [], payers: 0, active_members: 0 }, catalog, 30)
    expect(summary.arppuCents).toBeNull()
    expect(summary.payerRate).toBeNull()
    expect(summary.mrrCents).toBe(0)
  })
})

describe('experiment statistics', () => {
  it('computes the standard normal CDF', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6)
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 5)
    expect(normalCdf(-1.959964)).toBeCloseTo(0.025, 5)
    expect(normalCdf(3)).toBeCloseTo(0.99865, 5)
  })

  it('runs a pooled two-proportion z-test against control', () => {
    const result = compareProportions({ successes: 100, trials: 1000 }, { successes: 130, trials: 1000 })
    expect(result!.lift).toBeCloseTo(0.03, 10)
    expect(result!.z).toBeCloseTo(2.1027, 3)
    expect(result!.p).toBeCloseTo(0.0355, 3)
    const worse = compareProportions({ successes: 130, trials: 1000 }, { successes: 100, trials: 1000 })
    expect(worse!.z).toBeCloseTo(-2.1027, 3)
    expect(worse!.p).toBeCloseTo(result!.p, 10)
  })

  it('returns nothing when a test is undefined', () => {
    expect(compareProportions({ successes: 0, trials: 0 }, { successes: 1, trials: 10 })).toBeNull()
    expect(compareProportions({ successes: 0, trials: 50 }, { successes: 0, trials: 50 })).toBeNull()
    expect(compareProportions({ successes: 50, trials: 50 }, { successes: 50, trials: 50 })).toBeNull()
  })

  it('flags a sample ratio mismatch at p < 0.001 once there are 100 exposures', () => {
    expect(sampleRatioMismatch([50, 49])).toBeNull()
    expect(sampleRatioMismatch([500, 500])).toEqual({ chiSquare: 0, mismatch: false })
    expect(sampleRatioMismatch([550, 450])).toEqual({ chiSquare: 10, mismatch: false })
    expect(sampleRatioMismatch([560, 440])!.mismatch).toBe(true)
    expect(sampleRatioMismatch([400, 300, 300])!.mismatch).toBe(true)
    expect(sampleRatioMismatch([340, 330, 330])!.mismatch).toBe(false)
  })
})
