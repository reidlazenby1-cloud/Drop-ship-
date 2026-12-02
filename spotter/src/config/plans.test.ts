import { describe, expect, it } from 'vitest'
import { PLAN_DEFAULTS, PLAN_KEYS, formatMoney, monthsIn, withSavings } from './plans'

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
    expect(monthsIn('month', 3)).toBe(3)
    expect(monthsIn('year', 1)).toBe(12)
    expect(monthsIn('week', 52)).toBe(12)
  })
})

describe('withSavings', () => {
  const defaults = PLAN_KEYS.map((key) => ({ key, ...PLAN_DEFAULTS[key], priceId: null, currency: 'usd' }))

  it('lands the default plans on clean per-month prices', () => {
    expect(withSavings(defaults).map((p) => p.perMonthCents)).toEqual([1999, 1499, 999])
  })

  it('reports honest savings against the monthly plan', () => {
    expect(withSavings(defaults).map((p) => p.savingsPct)).toEqual([0, 25, 50])
  })

  it('never shows a negative saving and skips savings without a monthly plan', () => {
    const pricey = defaults.map((p) => (p.key === 'spotter_max_annual' ? { ...p, amountCents: 30000 } : p))
    expect(withSavings(pricey).find((p) => p.key === 'spotter_max_annual')?.savingsPct).toBe(0)
    expect(withSavings(defaults.slice(1)).every((p) => p.savingsPct === 0)).toBe(true)
  })
})
