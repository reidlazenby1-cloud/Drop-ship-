import type { Database } from '@/lib/supabase/database.types'

export type Gender = Database['public']['Enums']['gender']
export type RelationshipGoal = Database['public']['Enums']['relationship_goal']
export type KidsPlan = Database['public']['Enums']['kids_plan']
export type Habit = Database['public']['Enums']['habit']

export const GENDERS: { value: Gender; label: string; plural: string }[] = [
  { value: 'woman', label: 'Woman', plural: 'Women' },
  { value: 'man', label: 'Man', plural: 'Men' },
  { value: 'nonbinary', label: 'Nonbinary', plural: 'Nonbinary people' },
]

/** What people are looking for, most to least committed (the order the score measures distance on). */
export const GOAL_ORDER: RelationshipGoal[] = [
  'long_term',
  'long_term_open',
  'figuring_out',
  'short_term_open',
  'short_term',
]

export const GOALS: Record<
  RelationshipGoal,
  { label: string; short: string; emoji: string; hint: string; together: string }
> = {
  long_term: {
    label: 'A long-term partner',
    short: 'Long-term',
    emoji: '💞',
    hint: 'Looking for my person',
    together: 'You both want something long-term',
  },
  long_term_open: {
    label: 'Long-term, open to short',
    short: 'Long-term, no rush',
    emoji: '🌹',
    hint: 'Serious, but no rush',
    together: 'You both want long-term, no rush',
  },
  figuring_out: {
    label: 'Still figuring it out',
    short: 'Figuring it out',
    emoji: '🤔',
    hint: 'Open to seeing where it goes',
    together: "You're both still figuring it out",
  },
  short_term_open: {
    label: 'Short-term, open to long',
    short: 'Fun, open to more',
    emoji: '🥂',
    hint: 'Fun first, open to more',
    together: 'You both want fun first, open to more',
  },
  short_term: {
    label: 'Short-term fun',
    short: 'Short-term',
    emoji: '🎉',
    hint: 'Keeping it light',
    together: 'You both want to keep it light',
  },
}

export const KIDS_ORDER: KidsPlan[] = ['want', 'open', 'not_sure', 'dont_want', 'have_want_more', 'have_done']

export const KIDS: Record<KidsPlan, { label: string }> = {
  want: { label: 'Want kids' },
  open: { label: 'Open to kids' },
  not_sure: { label: 'Not sure about kids' },
  dont_want: { label: "Don't want kids" },
  have_want_more: { label: 'Have kids, want more' },
  have_done: { label: "Have kids, don't want more" },
}

export const HABIT_ORDER: Habit[] = ['never', 'sometimes', 'often']

export const DRINKING: Record<Habit, { option: string; label: string }> = {
  never: { option: 'Never', label: "Doesn't drink" },
  sometimes: { option: 'Socially', label: 'Drinks socially' },
  often: { option: 'Regularly', label: 'Drinks regularly' },
}

export const SMOKING: Record<Habit, { option: string; label: string }> = {
  never: { option: 'Never', label: "Doesn't smoke" },
  sometimes: { option: 'Sometimes', label: 'Smokes sometimes' },
  often: { option: 'Regularly', label: 'Smokes regularly' },
}

/** The JSON breakdown returned by public.compat_breakdown (and by compatBreakdown below). */
export type CompatScore = {
  total: number
  goal: number
  interests: number
  lifestyle: number
  prompts: number
  same_goal: boolean
  kids_aligned: boolean
  same_drinking: boolean
  same_smoking: boolean
  shared_interests: string[]
  shared_prompts: number
}

export type CompatInput = {
  interests: string[]
  goal: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
  promptIds?: string[]
  terms?: string[]
}

/** 1 wants (more) kids, 0 open or unsure, -1 doesn't, null didn't say. Mirrors public.kids_stance. */
export function kidsStance(kids: KidsPlan | null): 1 | 0 | -1 | null {
  if (kids === null) return null
  if (kids === 'want' || kids === 'have_want_more') return 1
  if (kids === 'dont_want' || kids === 'have_done') return -1
  return 0
}

function habitFit(a: Habit | null, b: Habit | null) {
  if (!a || !b) return 0.5
  if (a === b) return 1
  return Math.abs(HABIT_ORDER.indexOf(a) - HABIT_ORDER.indexOf(b)) === 1 ? 0.6 : 0.1
}

/** Round like Postgres numeric: snap float noise to 6 decimals first so exact halves round up. */
const pgRound = (x: number) => Math.round(Math.round(x * 1e6) / 1e6)

const GOAL_STEP = [1, 0.7, 0.4, 0.15, 0]

/**
 * Same Page compatibility, 0 to 100. Mirrors public.compat_breakdown exactly (the database stays the source
 * of truth; this powers previews like the landing-page demo).
 * Weights: what you're looking for 40%, lifestyle 25%, shared interests 25%, prompts 10%.
 */
export function compatBreakdown(a: CompatInput, b: CompatInput): CompatScore {
  const goal = !a.goal || !b.goal ? 0.5 : GOAL_STEP[Math.abs(GOAL_ORDER.indexOf(a.goal) - GOAL_ORDER.indexOf(b.goal))]!

  const ka = kidsStance(a.kids)
  const kb = kidsStance(b.kids)
  const kids =
    ka === null || kb === null
      ? 0.5
      : ka === kb && ka !== 0
        ? 1
        : ka === 0 && kb === 0
          ? 0.7
          : ka === 0 || kb === 0
            ? 0.6
            : 0
  const lifestyle = 0.5 * kids + 0.25 * habitFit(a.drinking, b.drinking) + 0.25 * habitFit(a.smoking, b.smoking)

  const theirs = new Set(b.interests)
  const shared = [...new Set(a.interests)].filter((i) => theirs.has(i)).sort()
  const interests =
    a.interests.length && b.interests.length
      ? 0.75 * Math.min(1, shared.length / 2) + 0.25 * ((2 * shared.length) / (a.interests.length + b.interests.length))
      : 0

  const theirPrompts = new Set(b.promptIds ?? [])
  const sharedPrompts = new Set((a.promptIds ?? []).filter((p) => theirPrompts.has(p))).size
  const theirTerms = new Set(b.terms ?? [])
  const sharedTerms = new Set((a.terms ?? []).filter((t) => theirTerms.has(t))).size
  const prompts = 0.4 * Math.min(1, sharedPrompts / 2) + 0.6 * Math.min(1, sharedTerms / 5)

  return {
    total: pgRound(100 * (0.4 * goal + 0.25 * lifestyle + 0.25 * interests + 0.1 * prompts)),
    goal: pgRound(100 * goal),
    interests: pgRound(100 * interests),
    lifestyle: pgRound(100 * lifestyle),
    prompts: pgRound(100 * prompts),
    same_goal: a.goal !== null && a.goal === b.goal,
    kids_aligned: ka !== null && ka === kb && ka !== 0,
    same_drinking: a.drinking !== null && a.drinking === b.drinking,
    same_smoking: a.smoking !== null && a.smoking === b.smoking,
    shared_interests: shared,
    shared_prompts: sharedPrompts,
  }
}

export function scoreTier(total: number): { label: string; tone: 'brand' | 'default' | 'muted' } {
  if (total >= 85) return { label: 'Rare match', tone: 'brand' }
  if (total >= 70) return { label: 'Great match', tone: 'brand' }
  if (total >= 50) return { label: 'Good match', tone: 'default' }
  return { label: 'Different vibes', tone: 'muted' }
}

type Side = {
  looking_for: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
}

/** "live music" from "Live music", but "reality TV" keeps its capitals. */
function lowerFirst(label: string) {
  return /^[A-Z][a-z]/.test(label) ? label[0]!.toLowerCase() + label.slice(1) : label
}

/**
 * Plain-English reasons behind a score, strongest first: what you're looking for, shared interests, kids,
 * then habits and prompts. Only ever positive: differences are visible on the profile itself.
 */
export function matchReasons(
  viewer: Side,
  card: Side,
  score: CompatScore,
  interestLabel: (id: string) => string = (id) => id,
): string[] {
  const reasons: string[] = []
  if (score.same_goal && card.looking_for) reasons.push(GOALS[card.looking_for].together)

  const shared = score.shared_interests.map((id) => lowerFirst(interestLabel(id)))
  if (shared.length === 1) reasons.push(`Both into ${shared[0]}`)
  else if (shared.length === 2) reasons.push(`Both into ${shared[0]} and ${shared[1]}`)
  else if (shared.length > 2) reasons.push(`Both into ${shared[0]}, ${shared[1]} and ${shared.length - 2} more`)

  if (score.kids_aligned) {
    const stance = kidsStance(card.kids)
    const hasKids = viewer.kids === 'have_done' || card.kids === 'have_done'
    reasons.push(
      stance === 1 ? 'You both want kids' : hasKids ? 'Neither of you wants more kids' : 'Neither of you wants kids',
    )
  }
  if (score.same_smoking && card.smoking === 'never') reasons.push('Neither of you smokes')
  if (score.same_drinking && card.drinking === 'never') reasons.push('Neither of you drinks')
  if (score.same_drinking && card.drinking === 'sometimes') reasons.push('Both social drinkers')
  if (score.shared_prompts > 0) reasons.push('You answered the same prompt')
  return reasons
}
