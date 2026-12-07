import { describe, expect, it } from 'vitest'
import {
  STEPS,
  chapterPosition,
  cleanShares,
  chapterStates,
  firstBlockingIndex,
  isStepValid,
  maxReachableIndex,
  resolveResume,
  samePageSignal,
  stepIndex,
  type FlowValues,
} from './flow-steps'

const empty: FlowValues = {
  name: '',
  dob: { month: '', day: '', year: '' },
  identity: { gender: null, genderIdentity: '', showMe: [] },
  city: null,
  heightCm: null,
  jobTitle: '',
  intentions: { looking_for: null, kids: null, drinking: null, smoking: null },
  photoCount: 0,
  prompts: [null, null, null],
  interests: [],
}

const complete: FlowValues = {
  name: 'Jordan',
  dob: { month: '04', day: '12', year: '1995' },
  identity: { gender: 'woman', genderIdentity: '', showMe: ['man'] },
  city: { id: 4671654, label: 'Austin, TX' },
  heightCm: null,
  jobTitle: '',
  intentions: { looking_for: 'long_term', kids: null, drinking: null, smoking: null },
  photoCount: 3,
  prompts: [
    { prompt_id: 'first_date', answer: 'Tacos and a long walk' },
    { prompt_id: 'typical_sunday', answer: 'Farmers market' },
    { prompt_id: 'green_flags', answer: 'Texts back' },
  ],
  interests: ['coffee', 'dogs', 'tacos'],
}

describe('steps', () => {
  it('every chapter has at least one step and the pledge closes the flow', () => {
    expect(STEPS.at(-1)?.id).toBe('pledge')
    for (const chapter of ['you', 'intentions', 'photos', 'prompts', 'quiz']) {
      expect(STEPS.some((s) => s.chapter === chapter)).toBe(true)
    }
  })

  it('validates each step', () => {
    expect(isStepValid('basics', empty, false)).toBe(false)
    expect(isStepValid('basics', { ...empty, name: 'Jordan' }, true)).toBe(true)
    expect(isStepValid('basics', { ...empty, name: 'Jordan' }, false)).toBe(false)
    expect(isStepValid('basics', { ...empty, name: 'J0rdan' }, true)).toBe(false)
    expect(isStepValid('photos', { ...empty, photoCount: 2 }, false)).toBe(false)
    expect(isStepValid('photos', { ...empty, photoCount: 3 }, false)).toBe(true)
    expect(isStepValid('interests', { ...empty, interests: ['a', 'b'] }, false)).toBe(false)
    expect(isStepValid('kids', empty, false)).toBe(true)
    expect(isStepValid('details', { ...empty, jobTitle: 'x'.repeat(61) }, false)).toBe(false)
  })

  it('finds the first step that blocks finishing, skipping optional ones', () => {
    expect(STEPS[firstBlockingIndex(empty, false)]?.id).toBe('basics')
    expect(STEPS[firstBlockingIndex(complete, true)]?.id).toBe('pledge')
    expect(STEPS[firstBlockingIndex({ ...complete, photoCount: 1 }, true)]?.id).toBe('photos')
  })

  it('never lets a member skip past a required step', () => {
    const v = { ...complete, photoCount: 1 }
    expect(maxReachableIndex(v, true, STEPS.length - 1)).toBe(stepIndex('photos'))
    expect(maxReachableIndex(complete, true, stepIndex('kids'))).toBe(stepIndex('kids'))
  })
})

describe('resolveResume', () => {
  it('prefers the step in the address bar when it is reachable', () => {
    const r = resolveResume({
      values: complete,
      dobLocked: true,
      urlStep: 'goal',
      savedStep: 'prompts',
      savedFurthest: 'interests',
    })
    expect(STEPS[r.index]?.id).toBe('goal')
    expect(STEPS[r.furthest]?.id).toBe('pledge')
  })

  it('falls back to the saved step on a new device', () => {
    const r = resolveResume({
      values: { ...complete, interests: [] },
      dobLocked: true,
      urlStep: null,
      savedStep: 'drinking',
      savedFurthest: 'smoking',
    })
    expect(STEPS[r.index]?.id).toBe('drinking')
  })

  it('ignores unknown or unreachable steps', () => {
    const r = resolveResume({
      values: { ...empty, name: 'Jordan' },
      dobLocked: true,
      urlStep: 'pledge',
      savedStep: 'nonsense',
      savedFurthest: 'pledge',
    })
    expect(STEPS[r.index]?.id).toBe('identity')
  })

  it('resumes members with no saved progress at their first unanswered step', () => {
    const r = resolveResume({
      values: { ...complete, prompts: [null, null, null] },
      dobLocked: true,
      urlStep: null,
      savedStep: null,
      savedFurthest: null,
    })
    expect(STEPS[r.index]?.id).toBe('prompts')
  })

  it('shows an optional step the member stopped on', () => {
    const r = resolveResume({
      values: { ...empty, name: 'Jordan', identity: complete.identity, city: complete.city },
      dobLocked: true,
      urlStep: null,
      savedStep: 'details',
      savedFurthest: 'details',
    })
    expect(STEPS[r.index]?.id).toBe('details')
  })
})

describe('chapters', () => {
  it('fills chapters as their steps are passed', () => {
    const states = chapterStates(stepIndex('kids'))
    expect(states.map((s) => s.status)).toEqual(['done', 'current', 'upcoming', 'upcoming', 'upcoming'])
    expect(states[0]?.done).toBe(1)
    expect(states[1]?.done).toBe(0.5)
  })

  it('marks every chapter done on the pledge', () => {
    expect(chapterStates(stepIndex('pledge')).every((s) => s.status === 'done' && s.done === 1)).toBe(true)
    expect(chapterPosition(stepIndex('pledge'))).toBeNull()
  })

  it('numbers steps within a chapter', () => {
    expect(chapterPosition(stepIndex('smoking'))).toMatchObject({ number: 5, step: 2, steps: 3 })
    expect(chapterPosition(stepIndex('photos'))).toMatchObject({ number: 3, step: 1, steps: 1 })
  })
})

describe('samePageSignal', () => {
  it('counts only what has been answered, weighted like the score', () => {
    expect(samePageSignal(empty)).toBe(0)
    expect(samePageSignal({ ...empty, intentions: { ...empty.intentions, looking_for: 'long_term' } })).toBe(40)
    expect(samePageSignal(complete)).toBe(75)
    expect(
      samePageSignal({
        ...complete,
        intentions: { looking_for: 'long_term', kids: 'want', drinking: 'never', smoking: 'never' },
      }),
    ).toBe(100)
  })

  it('credits interests and prompts as they come in', () => {
    expect(samePageSignal({ ...empty, interests: ['a'] })).toBe(8)
    expect(samePageSignal({ ...empty, prompts: [{ prompt_id: 'x', answer: 'hello there' }, null, null] })).toBe(3)
  })
})

describe('cleanShares', () => {
  it('keeps whole percentages and drops anything else', () => {
    expect(cleanShares(null)).toEqual({})
    expect(cleanShares({ kids: { want: 34, open: 'x', no: 140, half: 2.5 }, other: { a: 1 } })).toEqual({
      kids: { want: 34 },
    })
  })
})
