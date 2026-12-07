import { describe, expect, it } from 'vitest'
import { ORB_FAR, ORB_NEAR, orbSeparation } from './same-page-orb'

describe('orbSeparation', () => {
  it('pulls the circles together as the score rises', () => {
    const r = 20
    const steps = [0, 50, 70, 85, 100].map((v) => orbSeparation(v, r))
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeLessThanOrEqual(steps[i - 1]!)
    expect(orbSeparation(90, r)).toBeLessThan(orbSeparation(60, r))
  })

  it('keeps a fixed footprint and always shows two circles', () => {
    expect(orbSeparation(0, 10)).toBe(ORB_FAR * 10)
    expect(orbSeparation(-20, 10)).toBe(ORB_FAR * 10)
    expect(orbSeparation(100, 10)).toBe(ORB_NEAR * 10)
    expect(orbSeparation(250, 10)).toBe(ORB_NEAR * 10)
    // Even a perfect score leaves each circle mostly its own.
    expect(ORB_NEAR).toBeGreaterThanOrEqual(0.7)
  })
})
