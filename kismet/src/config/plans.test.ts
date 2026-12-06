import { describe, expect, it } from 'vitest'
import { PLAN_DEFAULTS, PLAN_KEYS, formatMoney, monthsIn, tierOfPlan, withSavings } from './plans'
import { PACK_DEFAULTS, PACK_KEYS, isPackKey, packLabel } from './packs'

describe('formatMoney', () => {
  it('drops cents only for whole amounts', () => {
    expect(formatMoney(1999)).toBe('$19.99')
    expect(formatMoney(1000)).toBe('$10')
    expect(formatMoney(4497, 'eur')).toBe('€44.97')
  })
})

describe('monthsIn', () => {
  it('normalizes billing intervals to months', () => {
    expect(monthsIn('month', 1)).toBe(1)
    expect(monthsIn('month', 6)).toBe(6)
    expect(monthsIn('year', 1)).toBe(12)
    expect(monthsIn('week', 52)).toBe(12)
  })
})

describe('withSavings', () => {
  const defaults = PLAN_KEYS.map((key) => ({ key, ...PLAN_DEFAULTS[key], priceId: null, currency: 'usd' }))
  const byKey = (plans: ReturnType<typeof withSavings>) => Object.fromEntries(plans.map((p) => [p.key, p]))

  it('lands the default plans on sensible per-month prices', () => {
    const plans = byKey(withSavings(defaults))
    expect(plans.premium_monthly!.perMonthCents).toBe(1999)
    expect(plans.premium_semiannual!.perMonthCents).toBe(1333)
    expect(plans.premium_annual!.perMonthCents).toBe(999)
    expect(plans.select_semiannual!.perMonthCents).toBe(2667)
  })

  it('compares each plan with the monthly plan of its own tier', () => {
    const plans = byKey(withSavings(defaults))
    expect(plans.premium_semiannual!.savingsPct).toBe(33)
    expect(plans.select_semiannual!.savingsPct).toBe(33)
    expect(plans.select_monthly!.savingsPct).toBe(0)
  })

  it('never shows a negative saving and skips savings without a monthly plan', () => {
    const pricey = defaults.map((p) => (p.key === 'premium_annual' ? { ...p, amountCents: 30000 } : p))
    expect(byKey(withSavings(pricey)).premium_annual!.savingsPct).toBe(0)
    const noMonthly = defaults.filter((p) => p.key !== 'premium_monthly')
    expect(
      withSavings(noMonthly)
        .filter((p) => p.tier === 'plus')
        .every((p) => p.savingsPct === 0),
    ).toBe(true)
  })

  it('shows two featured plans per tier', () => {
    for (const tier of ['plus', 'select'] as const) {
      expect(defaults.filter((p) => p.tier === tier && p.featured)).toHaveLength(2)
    }
  })
})

describe('tiers and packs', () => {
  it('derives the tier from the lookup key, as the database does', () => {
    expect(tierOfPlan('select_monthly')).toBe('select')
    expect(tierOfPlan('premium_annual')).toBe('plus')
    expect(tierOfPlan(null)).toBeNull()
    for (const key of PLAN_KEYS) expect(tierOfPlan(key)).toBe(PLAN_DEFAULTS[key].tier)
  })

  it('makes bigger packs cheaper per item', () => {
    for (const kind of ['star', 'boost'] as const) {
      const each = PACK_KEYS.filter((k) => PACK_DEFAULTS[k].kind === kind).map(
        (k) => PACK_DEFAULTS[k].amountCents / PACK_DEFAULTS[k].quantity,
      )
      expect([...each].sort((a, b) => b - a)).toEqual(each)
    }
  })

  it('validates pack keys and labels them', () => {
    expect(isPackKey('stars_12')).toBe(true)
    expect(isPackKey('stars_999')).toBe(false)
    expect(packLabel('boost', 1)).toBe('1 boost')
    expect(packLabel('star', 12)).toBe('12 stars')
  })
})
