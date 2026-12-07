import { describe, expect, it } from 'vitest'
import {
  PROMPT_IDEAS,
  coachAnswer,
  hasConcreteDetail,
  hasHook,
  isVague,
  promptIdeas,
  promptMixTip,
} from './prompt-coach'

const tipId = (promptId: string, answer: string) => {
  const r = coachAnswer(promptId, answer)
  return r.state === 'tip' ? r.tip.id : r.state
}

describe('prompt coach', () => {
  it('stays quiet on an empty answer', () => {
    expect(coachAnswer('first_date', '   ')).toEqual({ state: 'empty' })
  })

  it('asks for more on short answers', () => {
    expect(tipId('first_date', 'Tacos')).toBe('short')
    expect(tipId('typical_sunday', 'Sleeping in, brunch')).toBe('short')
  })

  it('flags phrases everyone uses, with a rewrite idea', () => {
    for (const answer of [
      'I love to travel and try new food',
      'Work hard, play hard is basically my motto',
      'Looking for my partner in crime for weekends',
      'Someone honest and loyal who wants the same things',
      'Good vibes only, nothing too serious please',
      'Just ask',
      'idk',
    ]) {
      const r = coachAnswer('typical_sunday', answer)
      expect(r.state, answer).toBe('tip')
      if (r.state === 'tip') {
        expect(r.tip.id, answer).toBe('generic')
        expect(r.tip.idea.length).toBeGreaterThan(10)
      }
    }
  })

  it('handles curly apostrophes', () => {
    expect(tipId('typical_sunday', 'I don’t know what to put here honestly')).toBe('generic')
  })

  it('asks for a concrete detail when an answer is mostly vague words', () => {
    expect(tipId('looking_for', 'Someone fun and chill who loves life and good times')).toBe('specific')
    expect(isVague('Fun times with good people and new things')).toBe(true)
    expect(isVague('Tacos from a truck, then a sunset walk')).toBe(false)
  })

  it('treats numbers, quotes and names as concrete', () => {
    expect(hasConcreteDetail('Ran my first 10K last spring')).toBe(true)
    expect(hasConcreteDetail('Anything by ABBA at full volume')).toBe(true)
    expect(hasConcreteDetail('My song is “Dancing Queen” obviously')).toBe(true)
    expect(hasConcreteDetail('Nice. Fun people')).toBe(false)
    expect(hasConcreteDetail('I like fun people')).toBe(false)
  })

  it('suggests a hook for statements that leave nothing to reply to', () => {
    expect(tipId('typical_sunday', 'Farmers market at nine, a nap and a pot of chili')).toBe('hook')
    expect(hasHook('Best tacos in town, and I will prove it')).toBe(true)
    expect(hasHook('What is your brunch order?')).toBe(true)
  })

  it('does not ask for a hook when the prompt is the hook', () => {
    expect(tipId('two_truths', 'I met an astronaut, I juggle, I skipped Star Wars')).toBe('strong')
    expect(tipId('unpopular_opinion', 'Breakfast for dinner beats dinner for dinner')).toBe('strong')
  })

  it('recognizes a strong answer', () => {
    expect(tipId('typical_sunday', 'Farmers market at 9, then chili for the street. What do you bring?')).toBe('strong')
  })

  it('rotates ideas and has two or more for every catalog prompt', () => {
    for (const [id, meta] of Object.entries(PROMPT_IDEAS)) expect(meta.ideas.length, id).toBeGreaterThanOrEqual(2)
    const first = coachAnswer('first_date', 'Tacos', 0)
    const second = coachAnswer('first_date', 'Tacos', 1)
    expect(first.state === 'tip' && second.state === 'tip' && first.tip.idea !== second.tip.idea).toBe(true)
    expect(promptIdeas('not_a_prompt').length).toBeGreaterThanOrEqual(2)
  })

  it('nudges for a mix of prompt categories', () => {
    expect(promptMixTip(['fun', 'fun', 'fun'])).toMatch(/Mix it up/)
    expect(promptMixTip(['fun', 'dating', 'fun'])).toBeNull()
    expect(promptMixTip(['fun', null, 'fun'])).toBeNull()
  })
})

describe('rewrite ideas', () => {
  it('suggests a hook-style idea for the hook tip and never echoes the answer back', () => {
    const answer = 'Farmers market at 9, a nap by 2, and a pot of chili big enough for the whole street'
    for (const seed of [0, 1, 2, 3]) {
      const result = coachAnswer('typical_sunday', answer, seed)
      expect(result.state).toBe('tip')
      if (result.state !== 'tip') continue
      expect(result.tip.id).toBe('hook')
      expect(result.tip.idea).toMatch(/\?/)
      expect(result.tip.idea.startsWith('Farmers market')).toBe(false)
    }
  })
})
