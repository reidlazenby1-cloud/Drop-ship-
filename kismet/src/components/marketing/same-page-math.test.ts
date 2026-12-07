import { describe, expect, it } from 'vitest'
import { ORB_NEAR } from '@/components/cards/same-page-orb'
import { compatBreakdown, GOAL_ORDER, HABIT_ORDER, KIDS_ORDER, type CompatScore } from '@/lib/compat'
import { SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseInterestLabel, showcaseScore } from '@/config/showcase'
import {
  apportionScore,
  cumulativeScore,
  partNotes,
  SCORE_PARTS,
  VENN_APART,
  VENN_NEAR,
  vennSeparation,
} from './same-page-math'

describe('vennSeparation', () => {
  it('starts apart and slides together as the score rises', () => {
    const r = 100
    expect(vennSeparation(0, r)).toBeGreaterThan(2 * r)
    const steps = [0, 18, 44, 65, 87, 92, 100].map((v) => vennSeparation(v, r))
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeLessThan(steps[i - 1]!)
  })

  it('ends where the in-app orb ends and clamps out-of-range input', () => {
    expect(VENN_NEAR).toBe(ORB_NEAR)
    expect(vennSeparation(100, 10)).toBeCloseTo(ORB_NEAR * 10)
    expect(vennSeparation(150, 10)).toBeCloseTo(ORB_NEAR * 10)
    expect(vennSeparation(-5, 10)).toBeCloseTo(VENN_APART * 10)
    expect(vennSeparation(Number.NaN, 10)).toBeCloseTo(VENN_APART * 10)
  })
})

describe('apportionScore', () => {
  it('splits the hero example into whole points that add up to the real total', () => {
    const { score } = showcaseScore(SHOWCASE_YOU, SHOWCASE_PEOPLE[0]!)
    expect(score.total).toBe(92)
    expect(apportionScore(score)).toEqual([40, 25, 22, 5])
    expect(cumulativeScore(apportionScore(score))).toEqual([40, 65, 87, 92])
  })

  it('always sums to the total and keeps every part within its weight', () => {
    // Every combination of goal, kids and habits, with a few interest and prompt overlaps.
    const interestSets = [[], ['a'], ['a', 'b'], ['a', 'b', 'c', 'd']]
    let checked = 0
    for (const goalA of [null, ...GOAL_ORDER])
      for (const goalB of GOAL_ORDER)
        for (const kids of [null, ...KIDS_ORDER])
          for (const habit of [null, ...HABIT_ORDER])
            for (const interests of interestSets) {
              const score = compatBreakdown(
                {
                  goal: goalA,
                  kids,
                  drinking: habit,
                  smoking: 'never',
                  interests: ['a', 'b', 'x'],
                  promptIds: ['p1', 'p2'],
                  terms: ['w1', 'w2', 'w3'],
                },
                {
                  goal: goalB,
                  kids: 'want',
                  drinking: 'sometimes',
                  smoking: habit,
                  interests,
                  promptIds: interests.length > 1 ? ['p1'] : [],
                  terms: interests.length > 2 ? ['w1', 'w2'] : [],
                },
              )
              const points = apportionScore(score)
              expect(points.reduce((a, b) => a + b, 0)).toBe(score.total)
              points.forEach((p, i) => {
                expect(p).toBeGreaterThanOrEqual(0)
                expect(p).toBeLessThanOrEqual(SCORE_PARTS[i]!.weight)
              })
              checked++
            }
    expect(checked).toBeGreaterThan(1000)
  })

  it('handles zero and full scores', () => {
    const zero = { total: 0, goal: 0, lifestyle: 0, interests: 0, prompts: 0 }
    expect(apportionScore(zero)).toEqual([0, 0, 0, 0])
    const full = { total: 100, goal: 100, lifestyle: 100, interests: 100, prompts: 100 }
    expect(apportionScore(full)).toEqual([40, 25, 25, 10])
  })
})

describe('partNotes', () => {
  const you = { ...SHOWCASE_YOU }

  it('explains a strong match in the app’s own words', () => {
    const maya = SHOWCASE_PEOPLE[0]!
    const { score } = showcaseScore(you, maya)
    expect(partNotes(you, maya, score, showcaseInterestLabel)).toEqual({
      goal: 'You both want something long-term',
      lifestyle: 'You both want kids · Neither of you smokes',
      interests: 'Both into dogs, hiking and 1 more',
      prompts: 'You answered the same prompt',
    })
  })

  it('stays neutral when there is little overlap', () => {
    const sam = SHOWCASE_PEOPLE[2]!
    const { score } = showcaseScore(you, sam)
    const notes = partNotes(you, sam, score as CompatScore, showcaseInterestLabel)
    expect(notes.goal).toBe('Sam: short-term fun')
    expect(notes.lifestyle).toBe('Different answers on kids and habits')
    expect(notes.prompts).toBe('Nothing in common here yet')
  })
})
