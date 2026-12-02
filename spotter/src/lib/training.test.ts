import { describe, expect, it } from 'vitest'
import { buildIcebreakers } from './icebreakers'
import { scoreTier, syncFacts, syncHeadline, type TrainingFocus } from './training'

const ppl: TrainingFocus[] = ['push', 'pull', 'legs', 'rest', 'push', 'pull', 'rest']
const upperLower: TrainingFocus[] = ['upper', 'lower', 'rest', 'upper', 'lower', 'cardio', 'rest']

describe('syncFacts', () => {
  it('finds same-focus days, shared rest days, window and styles', () => {
    const facts = syncFacts(
      { split: ppl, window: 'early', styles: ['powerlifting', 'running'] },
      { split: ['push', 'legs', 'legs', 'rest', 'push', 'core', 'rest'], window: 'early', styles: ['running'] },
    )
    expect(facts.sameDays).toEqual([
      { day: 'Mon', focus: 'push' },
      { day: 'Wed', focus: 'legs' },
      { day: 'Fri', focus: 'push' },
    ])
    expect(facts.sharedRest).toEqual(['Thu', 'Sun'])
    expect(facts.sameWindow).toBe('early')
    expect(facts.sharedStyles).toEqual(['running'])
  })

  it('ignores incomplete splits', () => {
    const facts = syncFacts({ split: ['push'], window: null, styles: [] }, { split: ppl, window: null, styles: [] })
    expect(facts.sameDays).toEqual([])
    expect(facts.sharedRest).toEqual([])
    expect(facts.sameWindow).toBeNull()
  })
})

describe('syncHeadline', () => {
  it('leads with leg day twins', () => {
    const facts = syncFacts({ split: ppl, window: null, styles: [] }, { split: ppl, window: null, styles: [] })
    expect(syncHeadline(facts)).toBe('Leg day twins on Wed')
  })

  it('falls back to shared rest days for date night', () => {
    const facts = syncFacts(
      { split: ppl, window: null, styles: [] },
      { split: upperLower, window: 'evening', styles: [] },
    )
    expect(syncHeadline(facts)).toBe("You both rest Sun. Date night's open.")
  })

  it('returns nothing when there is no overlap', () => {
    const facts = syncFacts(
      { split: ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'cardio'], window: 'early', styles: [] },
      { split: upperLower, window: 'late', styles: [] },
    )
    expect(syncHeadline(facts)).toBeNull()
  })
})

describe('scoreTier', () => {
  it('labels score bands', () => {
    expect(scoreTier(92).label).toBe('Superset material')
    expect(scoreTier(70).label).toBe('Strong sync')
    expect(scoreTier(55).tone).toBe('default')
    expect(scoreTier(10).tone).toBe('muted')
  })
})

describe('buildIcebreakers', () => {
  it('always offers exactly three openers, one of them about Split Sync', () => {
    const facts = syncFacts({ split: ppl, window: null, styles: [] }, { split: ppl, window: null, styles: [] })
    const openers = buildIcebreakers(
      'Sam',
      [
        { prompt_id: 'walkout_song', prompt: 'My walkout song', answer: 'Till I Collapse' },
        { prompt_id: 'rest_day', prompt: 'Rest day looks like', answer: 'Sauna and tacos.' },
        { prompt_id: 'unknown_prompt', prompt: 'Something new', answer: 'Something else' },
      ],
      facts,
    )
    expect(openers).toHaveLength(3)
    expect(openers[0]).toContain('Till I Collapse')
    expect(openers[1]).toBe('We both hit push on Mon. Same gym or rival gyms?')
    expect(openers[2]).toBe('Rest day plan: Sauna and tacos. Is there room for one more?')
  })
})
