import { parseDob, type DobParts } from '@/lib/dates'
import { MIN_PHOTOS } from '@/lib/photos'
import { isIdentityComplete, type IdentityDraft } from '@/components/profile/identity-editor'
import { isIntentionsComplete, type IntentionsDraft } from '@/components/profile/intentions-editor'
import { isPromptDraftComplete, type PromptDraft } from '@/components/profile/prompt-editor'

/**
 * The profile builder as chapters of short steps. Order matters: the first screens are the lightest
 * (drop-off concentrates there), the investment comes after, and the Same Page quiz runs last so the
 * reveal lands right after it.
 */
export const CHAPTERS = [
  { id: 'you', title: 'You' },
  { id: 'intentions', title: 'Your intentions' },
  { id: 'photos', title: 'Your photos' },
  { id: 'prompts', title: 'Your prompts' },
  { id: 'quiz', title: 'Your Same Page quiz' },
] as const

export type ChapterId = (typeof CHAPTERS)[number]['id']

export const STEP_IDS = [
  'basics',
  'identity',
  'location',
  'details',
  'goal',
  'kids',
  'photos',
  'prompts',
  'drinking',
  'smoking',
  'interests',
  'pledge',
] as const

export type StepId = (typeof STEP_IDS)[number]

export type StepDef = {
  id: StepId
  /** null for the closing pledge, which sits after every chapter. */
  chapter: ChapterId | null
  /** Optional steps can always be continued (or skipped). */
  optional: boolean
}

export const STEPS: readonly StepDef[] = [
  { id: 'basics', chapter: 'you', optional: false },
  { id: 'identity', chapter: 'you', optional: false },
  { id: 'location', chapter: 'you', optional: false },
  { id: 'details', chapter: 'you', optional: true },
  { id: 'goal', chapter: 'intentions', optional: false },
  { id: 'kids', chapter: 'intentions', optional: true },
  { id: 'photos', chapter: 'photos', optional: false },
  { id: 'prompts', chapter: 'prompts', optional: false },
  { id: 'drinking', chapter: 'quiz', optional: true },
  { id: 'smoking', chapter: 'quiz', optional: true },
  { id: 'interests', chapter: 'quiz', optional: false },
  { id: 'pledge', chapter: null, optional: false },
]

export function isStepId(value: unknown): value is StepId {
  return typeof value === 'string' && (STEP_IDS as readonly string[]).includes(value)
}

export function stepIndex(id: StepId): number {
  return STEP_IDS.indexOf(id)
}

export const NAME_RE = /^\p{L}[\p{L} .'-]*$/u
export const NAME_MAX = 30
export const JOB_MAX = 60
export const INTERESTS_MIN = 3
export const INTERESTS_MAX = 10

/** Everything the builder collects (photos live on the server as soon as they're uploaded, so only their count). */
export type FlowValues = {
  name: string
  dob: DobParts
  identity: IdentityDraft
  city: { id: number; label: string } | null
  heightCm: number | null
  jobTitle: string
  intentions: IntentionsDraft
  photoCount: number
  prompts: (PromptDraft | null)[]
  interests: string[]
}

export function isNameValid(name: string) {
  const trimmed = name.trim()
  return NAME_RE.test(trimmed) && trimmed.length <= NAME_MAX
}

/** Whether a step's answers are good enough to continue past it. */
export function isStepValid(id: StepId, v: FlowValues, dobLocked: boolean): boolean {
  switch (id) {
    case 'basics':
      return isNameValid(v.name) && (dobLocked || !('error' in parseDob(v.dob)))
    case 'identity':
      return isIdentityComplete(v.identity)
    case 'location':
      return Boolean(v.city)
    case 'details':
      return v.jobTitle.trim().length <= JOB_MAX
    case 'goal':
      return isIntentionsComplete(v.intentions)
    case 'kids':
    case 'drinking':
    case 'smoking':
    case 'pledge':
      return true
    case 'photos':
      return v.photoCount >= MIN_PHOTOS
    case 'prompts':
      return isPromptDraftComplete(v.prompts)
    case 'interests':
      return v.interests.length >= INTERESTS_MIN && v.interests.length <= INTERESTS_MAX
  }
}

/** The first step that still blocks finishing (optional steps never do). */
export function firstBlockingIndex(v: FlowValues, dobLocked: boolean): number {
  const index = STEPS.findIndex((s) => !s.optional && !isStepValid(s.id, v, dobLocked))
  return index === -1 ? STEPS.length - 1 : index
}

/**
 * The furthest step a member may open: as far as they've been, but never past a required step that isn't
 * answered yet (a stale link or the browser's forward button can't skip ahead).
 */
export function maxReachableIndex(v: FlowValues, dobLocked: boolean, furthest: number): number {
  return Math.max(0, Math.min(furthest, firstBlockingIndex(v, dobLocked)))
}

/**
 * Where to open the builder: the step in the address bar (a refresh), else the step saved on the server (a
 * new tab or device), else the first unanswered step. Members who started before progress was saved have
 * no saved step, so their furthest step is the first one still blocking.
 */
export function resolveResume(input: {
  values: FlowValues
  dobLocked: boolean
  urlStep: string | null
  savedStep: string | null
  savedFurthest: string | null
}): { index: number; furthest: number } {
  const blocking = firstBlockingIndex(input.values, input.dobLocked)
  const saved = isStepId(input.savedFurthest) ? stepIndex(input.savedFurthest) : -1
  const furthest = Math.max(saved, blocking)
  const max = maxReachableIndex(input.values, input.dobLocked, furthest)
  for (const candidate of [input.urlStep, input.savedStep]) {
    if (isStepId(candidate) && stepIndex(candidate) <= max) return { index: stepIndex(candidate), furthest }
  }
  return { index: max, furthest }
}

export type ChapterState = {
  id: ChapterId
  title: string
  /** 0 to 1: how much of the chapter is behind the member. */
  done: number
  status: 'done' | 'current' | 'upcoming'
}

/** Chapter progress for the header: each chapter fills as its steps are passed. */
export function chapterStates(current: number): ChapterState[] {
  const step = STEPS[current]
  return CHAPTERS.map((chapter) => {
    const indexes = STEPS.flatMap((s, i) => (s.chapter === chapter.id ? [i] : []))
    const passed = indexes.filter((i) => i < current).length
    const done = passed / indexes.length
    const status: ChapterState['status'] =
      step?.chapter === chapter.id ? 'current' : passed === indexes.length ? 'done' : 'upcoming'
    return { id: chapter.id, title: chapter.title, done, status }
  })
}

/** Position inside the current chapter, e.g. question 2 of 3. Null for the pledge. */
export function chapterPosition(current: number): {
  chapter: (typeof CHAPTERS)[number]
  number: number
  step: number
  steps: number
} | null {
  const step = STEPS[current]
  if (!step?.chapter) return null
  const chapterIndex = CHAPTERS.findIndex((c) => c.id === step.chapter)
  const indexes = STEPS.flatMap((s, i) => (s.chapter === step.chapter ? [i] : []))
  return {
    chapter: CHAPTERS[chapterIndex]!,
    number: chapterIndex + 1,
    step: indexes.indexOf(current) + 1,
    steps: indexes.length,
  }
}

/**
 * How much of a Same Page score is computed from real answers rather than the neutral middle the score
 * uses for anything unanswered. Weights mirror the score (src/lib/compat.ts): what you're looking for 40,
 * lifestyle 25 (kids half of it, drinking and smoking a quarter each), interests 25, prompts 10.
 */
export const SIGNAL_PARTS = [
  { key: 'goal', label: "What you're looking for", weight: 40 },
  { key: 'kids', label: 'Kids', weight: 12.5 },
  { key: 'drinking', label: 'Drinking', weight: 6.25 },
  { key: 'smoking', label: 'Smoking', weight: 6.25 },
  { key: 'interests', label: 'Interests', weight: 25 },
  { key: 'prompts', label: 'Prompts', weight: 10 },
] as const

export type SignalKey = (typeof SIGNAL_PARTS)[number]['key']

export function signalShare(key: SignalKey, v: Pick<FlowValues, 'intentions' | 'interests' | 'prompts'>): number {
  switch (key) {
    case 'goal':
      return v.intentions.looking_for ? 1 : 0
    case 'kids':
      return v.intentions.kids ? 1 : 0
    case 'drinking':
      return v.intentions.drinking ? 1 : 0
    case 'smoking':
      return v.intentions.smoking ? 1 : 0
    case 'interests':
      return Math.min(1, v.interests.length / INTERESTS_MIN)
    case 'prompts':
      return Math.min(1, v.prompts.filter((p) => p && p.answer.trim().length >= 2).length / 3)
  }
}

/** 0 to 100. */
export function samePageSignal(v: Pick<FlowValues, 'intentions' | 'interests' | 'prompts'>): number {
  return Math.round(SIGNAL_PARTS.reduce((sum, part) => sum + part.weight * signalShare(part.key, v), 0))
}

export const SHARE_QUESTIONS = ['looking_for', 'kids', 'drinking', 'smoking', 'interests'] as const
export type ShareQuestion = (typeof SHARE_QUESTIONS)[number]

/**
 * From public.same_page_answer_shares(): whole percentages of members per answer. Empty until there are
 * enough members for the numbers to mean something.
 */
export type AnswerShares = Partial<Record<ShareQuestion, Record<string, number>>>

/** Keeps only well-formed numbers from the database answer (never trust a JSON shape blindly). */
export function cleanShares(raw: unknown): AnswerShares {
  if (!raw || typeof raw !== 'object') return {}
  const out: AnswerShares = {}
  for (const question of SHARE_QUESTIONS) {
    const answers = (raw as Record<string, unknown>)[question]
    if (!answers || typeof answers !== 'object') continue
    const clean: Record<string, number> = {}
    for (const [answer, pct] of Object.entries(answers as Record<string, unknown>)) {
      if (typeof pct === 'number' && Number.isInteger(pct) && pct >= 0 && pct <= 100) clean[answer] = pct
    }
    out[question] = clean
  }
  return out
}
