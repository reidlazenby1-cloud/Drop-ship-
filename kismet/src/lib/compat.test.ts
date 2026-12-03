import { describe, expect, it } from 'vitest'
import { compatBreakdown, kidsStance, matchReasons, scoreTier, type CompatInput } from './compat'

const base: CompatInput = {
  interests: ['coffee', 'hiking', 'dogs', 'travel'],
  goal: 'long_term',
  kids: 'want',
  drinking: 'sometimes',
  smoking: 'never',
  promptIds: ['first_date', 'two_truths', 'happy_place'],
  terms: ['coffee', 'walk'],
}

describe('compatBreakdown', () => {
  it('scores identical answers near the top and is symmetric', () => {
    const same = compatBreakdown(base, base)
    expect(same.total).toBe(96)
    expect(same.same_goal && same.kids_aligned && same.same_drinking && same.same_smoking).toBe(true)
    const other: CompatInput = {
      ...base,
      goal: 'short_term',
      kids: 'dont_want',
      interests: ['coffee', 'gaming', 'wine'],
    }
    expect(compatBreakdown(base, other).total).toBe(compatBreakdown(other, base).total)
  })

  it('weights what you are looking for most heavily', () => {
    const near = compatBreakdown(base, { ...base, goal: 'long_term_open' })
    const far = compatBreakdown(base, { ...base, goal: 'short_term' })
    expect(near.goal).toBe(70)
    expect(far.goal).toBe(0)
    expect(near.total - far.total).toBe(28)
  })

  it('treats opposite plans for kids as a real conflict', () => {
    expect(compatBreakdown(base, { ...base, kids: 'dont_want' }).lifestyle).toBe(50)
    expect(compatBreakdown(base, { ...base, kids: 'not_sure' }).lifestyle).toBe(80)
    expect(compatBreakdown(base, { ...base, kids: 'have_want_more' }).kids_aligned).toBe(true)
  })

  it('is neutral when someone skipped a question', () => {
    const skipped = compatBreakdown(base, { ...base, kids: null, drinking: null, smoking: null })
    expect(skipped.lifestyle).toBe(50)
    expect(skipped.kids_aligned).toBe(false)
  })

  it('lists shared interests in a stable order', () => {
    expect(compatBreakdown(base, { ...base, interests: ['travel', 'coffee', 'yoga'] }).shared_interests).toEqual([
      'coffee',
      'travel',
    ])
  })
})

describe('kidsStance', () => {
  it('groups answers by whether someone wants (more) kids', () => {
    expect([kidsStance('want'), kidsStance('have_want_more'), kidsStance('open'), kidsStance('have_done')]).toEqual([
      1, 1, 0, -1,
    ])
    expect(kidsStance(null)).toBeNull()
  })
})

describe('matchReasons', () => {
  const labels: Record<string, string> = { coffee: 'Coffee', travel: 'Travel', dogs: 'Dogs', hiking: 'Hiking' }
  const side = { looking_for: base.goal, kids: base.kids, drinking: base.drinking, smoking: base.smoking }

  it('explains a strong match in plain English, strongest reason first', () => {
    const score = compatBreakdown(base, base)
    expect(matchReasons(side, side, score, (id) => labels[id] ?? id)).toEqual([
      'You both want something long-term',
      'Both into coffee, dogs and 2 more',
      'You both want kids',
      'Neither of you smokes',
      'Both social drinkers',
      'You answered the same prompt',
    ])
  })

  it('never states a difference as a reason', () => {
    const them = { ...base, goal: 'short_term' as const, kids: 'dont_want' as const, interests: ['gaming'] }
    const score = compatBreakdown(base, them)
    const reasons = matchReasons(side, { ...side, looking_for: them.goal, kids: them.kids }, score)
    expect(reasons.some((r) => r.includes('long-term') || r.includes('kids') || r.includes('Both into'))).toBe(false)
  })
})

describe('scoreTier', () => {
  it('labels the bands', () => {
    expect([scoreTier(90).label, scoreTier(72).label, scoreTier(55).label, scoreTier(20).label]).toEqual([
      'Rare match',
      'Great match',
      'Good match',
      'Different vibes',
    ])
  })
})
