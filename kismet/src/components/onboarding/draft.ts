import { z } from 'zod'
import { GENDERS, GOAL_ORDER, HABIT_ORDER, KIDS_ORDER } from '@/lib/compat'
import { INTERESTS_MAX, isStepId, type FlowValues, type StepId } from './flow-steps'

/**
 * Unsaved input, kept in two places so nothing typed is ever lost:
 * - this tab's sessionStorage, written on every change (a refresh restores it exactly, and it's gone when
 *   the tab closes, so nothing lingers on a shared device);
 * - the server (public.onboarding_progress.draft), debounced, so a closed tab or another device resumes too.
 * Whichever copy was written last wins. Everything is validated on the way in: a draft is the member's own
 * data, but it must never be able to break the page.
 */
export const DRAFT_VERSION = 1

const gender = z.enum(GENDERS.map((g) => g.value) as [string, ...string[]])
const goal = z.enum(GOAL_ORDER as [string, ...string[]])
const kids = z.enum(KIDS_ORDER as [string, ...string[]])
const habit = z.enum(HABIT_ORDER as [string, ...string[]])

const draftSchema = z.object({
  v: z.literal(DRAFT_VERSION),
  savedAt: z.number().int().nonnegative(),
  step: z.string().max(32).optional(),
  name: z.string().max(60).optional(),
  dob: z.object({ month: z.string().max(2), day: z.string().max(2), year: z.string().max(4) }).optional(),
  identity: z
    .object({ gender: gender.nullable(), genderIdentity: z.string().max(60), showMe: z.array(gender).max(3) })
    .optional(),
  city: z
    .object({ id: z.number().int().positive(), label: z.string().min(1).max(200) })
    .nullable()
    .optional(),
  heightCm: z.number().int().min(100).max(250).nullable().optional(),
  jobTitle: z.string().max(80).optional(),
  intentions: z
    .object({
      looking_for: goal.nullable(),
      kids: kids.nullable(),
      drinking: habit.nullable(),
      smoking: habit.nullable(),
    })
    .optional(),
  prompts: z
    .array(z.object({ prompt_id: z.string().min(1).max(64), answer: z.string().max(400) }).nullable())
    .max(3)
    .optional(),
  interests: z.array(z.string().min(1).max(64)).max(20).optional(),
})

export type FlowDraft = z.infer<typeof draftSchema>

/** The fields a draft carries (photos are saved the moment they upload, so they never need one). */
export type DraftValues = Omit<FlowValues, 'photoCount'>

export function parseDraft(raw: unknown): FlowDraft | null {
  const result = draftSchema.safeParse(raw)
  return result.success ? result.data : null
}

export function buildDraft(values: DraftValues, step: StepId, savedAt: number): FlowDraft {
  return {
    v: DRAFT_VERSION,
    savedAt,
    step,
    name: values.name,
    dob: values.dob,
    identity: values.identity,
    city: values.city,
    heightCm: values.heightCm,
    jobTitle: values.jobTitle,
    intentions: values.intentions,
    prompts: values.prompts,
    interests: values.interests,
  }
}

/** The most recently written of two drafts (either may be missing). */
export function newerDraft(a: FlowDraft | null, b: FlowDraft | null): FlowDraft | null {
  if (!a) return b
  if (!b) return a
  return b.savedAt > a.savedAt ? b : a
}

/** The step a draft was written on, if it's still a step we know. */
export function draftStep(draft: FlowDraft | null): StepId | null {
  return draft && isStepId(draft.step) ? draft.step : null
}

/**
 * Lays a draft over what the server has. Anything the catalog no longer offers (a retired prompt or
 * interest) is dropped rather than resurrected.
 */
export function applyDraft(
  base: DraftValues,
  draft: FlowDraft | null,
  catalog: { promptIds: ReadonlySet<string>; interestIds: ReadonlySet<string> },
): DraftValues {
  if (!draft) return base
  const prompts = draft.prompts
    ? [0, 1, 2].map((i) => {
        const p = draft.prompts?.[i] ?? null
        return p && catalog.promptIds.has(p.prompt_id)
          ? { prompt_id: p.prompt_id, answer: p.answer.slice(0, 200) }
          : null
      })
    : base.prompts
  // Each prompt can only be answered once.
  const usedPrompts = new Set<string>()
  const uniquePrompts = prompts.map((p) => {
    if (!p || usedPrompts.has(p.prompt_id)) return null
    usedPrompts.add(p.prompt_id)
    return p
  })
  return {
    name: draft.name ?? base.name,
    dob: draft.dob ?? base.dob,
    identity: draft.identity
      ? {
          gender: draft.identity.gender as DraftValues['identity']['gender'],
          genderIdentity: draft.identity.genderIdentity,
          showMe: [...new Set(draft.identity.showMe)] as DraftValues['identity']['showMe'],
        }
      : base.identity,
    city: draft.city !== undefined ? draft.city : base.city,
    heightCm: draft.heightCm !== undefined ? draft.heightCm : base.heightCm,
    jobTitle: draft.jobTitle ?? base.jobTitle,
    intentions: draft.intentions ? (draft.intentions as DraftValues['intentions']) : base.intentions,
    prompts: uniquePrompts,
    interests: draft.interests
      ? [...new Set(draft.interests.filter((id) => catalog.interestIds.has(id)))].slice(0, INTERESTS_MAX)
      : base.interests,
  }
}

export function sessionDraftKey(userId: string) {
  return `kismet:onboarding:${userId}`
}
