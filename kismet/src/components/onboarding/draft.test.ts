import { describe, expect, it } from 'vitest'
import { applyDraft, buildDraft, draftStep, newerDraft, parseDraft, type DraftValues } from './draft'

const base: DraftValues = {
  name: '',
  dob: { month: '', day: '', year: '' },
  identity: { gender: null, genderIdentity: '', showMe: [] },
  city: null,
  heightCm: null,
  jobTitle: '',
  intentions: { looking_for: null, kids: null, drinking: null, smoking: null },
  prompts: [null, null, null],
  interests: [],
}

const catalog = {
  promptIds: new Set(['first_date', 'typical_sunday', 'green_flags']),
  interestIds: new Set(['coffee', 'dogs', 'tacos', 'hiking']),
}

describe('drafts', () => {
  it('round-trips through JSON', () => {
    const values: DraftValues = {
      ...base,
      name: 'Jordan',
      identity: { gender: 'woman', genderIdentity: '', showMe: ['man'] },
      prompts: [{ prompt_id: 'first_date', answer: 'Tacos' }, null, null],
      interests: ['coffee'],
    }
    const draft = parseDraft(JSON.parse(JSON.stringify(buildDraft(values, 'prompts', 1000))))
    expect(draft).not.toBeNull()
    expect(draftStep(draft)).toBe('prompts')
    expect(applyDraft(base, draft, catalog)).toEqual(values)
  })

  it('rejects anything malformed', () => {
    expect(parseDraft(null)).toBeNull()
    expect(parseDraft({})).toBeNull()
    expect(parseDraft({ v: 2, savedAt: 1 })).toBeNull()
    expect(parseDraft({ v: 1, savedAt: 1, identity: { gender: 'robot', genderIdentity: '', showMe: [] } })).toBeNull()
    expect(
      parseDraft({
        v: 1,
        savedAt: 1,
        intentions: { looking_for: 'forever', kids: null, drinking: null, smoking: null },
      }),
    ).toBeNull()
    expect(parseDraft({ v: 1, savedAt: 1, name: 'x'.repeat(200) })).toBeNull()
  })

  it('keeps server values the draft does not mention', () => {
    const server = { ...base, name: 'Sam', city: { id: 1, label: 'Austin, TX' } }
    const draft = parseDraft({ v: 1, savedAt: 1, jobTitle: 'Nurse' })
    expect(applyDraft(server, draft, catalog)).toEqual({ ...server, jobTitle: 'Nurse' })
  })

  it('lets a draft clear a value on purpose', () => {
    const server = { ...base, heightCm: 180, city: { id: 1, label: 'Austin, TX' } }
    const draft = parseDraft({ v: 1, savedAt: 1, heightCm: null, city: null })
    expect(applyDraft(server, draft, catalog)).toMatchObject({ heightCm: null, city: null })
  })

  it('drops retired prompts and interests, and repeated prompts', () => {
    const draft = parseDraft({
      v: 1,
      savedAt: 1,
      prompts: [
        { prompt_id: 'retired', answer: 'x' },
        { prompt_id: 'first_date', answer: 'a' },
        { prompt_id: 'first_date', answer: 'b' },
      ],
      interests: ['coffee', 'gone', 'coffee', 'dogs'],
    })
    const out = applyDraft(base, draft, catalog)
    expect(out.prompts).toEqual([null, { prompt_id: 'first_date', answer: 'a' }, null])
    expect(out.interests).toEqual(['coffee', 'dogs'])
  })

  it('picks the most recent copy', () => {
    const a = parseDraft({ v: 1, savedAt: 10 })
    const b = parseDraft({ v: 1, savedAt: 20 })
    expect(newerDraft(a, b)).toBe(b)
    expect(newerDraft(b, a)).toBe(b)
    expect(newerDraft(null, a)).toBe(a)
    expect(newerDraft(a, null)).toBe(a)
    expect(newerDraft(null, null)).toBeNull()
  })

  it('ignores a step it does not know', () => {
    expect(draftStep(parseDraft({ v: 1, savedAt: 1, step: 'warp' }))).toBeNull()
  })
})
