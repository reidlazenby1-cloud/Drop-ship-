import { GOALS, matchReasons, type CompatScore, type Habit, type KidsPlan, type RelationshipGoal } from '@/lib/compat'

/**
 * Geometry and storytelling for the website's large Same Page visual. The in-app orb keeps its circles
 * overlapping at every score (it sits on photos); the website has room to tell the whole story, so a 0
 * starts with the two circles just apart and they slide together as the score builds, ending exactly where
 * the in-app orb does at 100.
 */
export const VENN_APART = 2.08
/** Separation at 100, the same as the in-app orb's ORB_NEAR (kept as a plain constant so server code can use it). */
export const VENN_NEAR = 0.75

/** Center-to-center distance of the two circles, in multiples of the radius `r`. Monotonic in the score. */
export function vennSeparation(value: number, r: number) {
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)) / 100
  return r * (VENN_APART - (VENN_APART - VENN_NEAR) * v)
}

/** The four parts of the score, in the order the website builds it. Weights mirror public.compat_breakdown. */
export const SCORE_PARTS = [
  { key: 'goal', label: 'Looking for', weight: 40 },
  { key: 'lifestyle', label: 'Lifestyle', weight: 25 },
  { key: 'interests', label: 'Interests', weight: 25 },
  { key: 'prompts', label: 'Prompts', weight: 10 },
] as const

export type ScorePartKey = (typeof SCORE_PARTS)[number]['key']

/**
 * Splits a total score into whole points per part (largest remainder), so the build-up on screen always adds
 * up to the real total: every part lands between 0 and its weight, and the parts sum to `score.total`.
 */
export function apportionScore(score: Pick<CompatScore, 'total' | ScorePartKey>): number[] {
  const total = Math.max(0, Math.min(100, Math.round(score.total)))
  const raw = SCORE_PARTS.map((p) => (p.weight * Math.max(0, Math.min(100, score[p.key]))) / 100)
  const sum = raw.reduce((a, b) => a + b, 0)
  if (sum === 0 || total === 0) return SCORE_PARTS.map(() => 0)
  const scaled = raw.map((x) => (x * total) / sum)
  const points = scaled.map((x, i) => Math.min(SCORE_PARTS[i]!.weight, Math.floor(x)))
  let left = total - points.reduce((a, b) => a + b, 0)
  // Hand out the remaining points to the largest remainders, skipping parts that are already full.
  const order = scaled.map((x, i) => ({ i, rest: x - Math.floor(x) })).sort((a, b) => b.rest - a.rest || a.i - b.i)
  while (left > 0) {
    let gave = false
    for (const { i } of order) {
      if (left === 0) break
      if (points[i]! < SCORE_PARTS[i]!.weight) {
        points[i]! += 1
        left -= 1
        gave = true
      }
    }
    if (!gave) break
  }
  return points
}

/** Running totals after each part: [after goal, after lifestyle, after interests, final]. */
export function cumulativeScore(points: readonly number[]) {
  let running = 0
  return points.map((p) => (running += p))
}

type Side = {
  name: string
  looking_for: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
}

/** One plain-English line per part, using the app's own reason wording where there is overlap. */
export function partNotes(
  you: Side,
  them: Side,
  score: CompatScore,
  interestLabel: (id: string) => string,
): Record<ScorePartKey, string> {
  const reasons = matchReasons(you, them, score, interestLabel)
  const lifestyle = reasons.filter(
    (r) => /kids|smokes|drinks|drinker/i.test(r) && !/^Both into/.test(r) && !/prompt/.test(r),
  )
  const interests = reasons.find((r) => r.startsWith('Both into'))
  return {
    goal:
      score.same_goal && them.looking_for
        ? GOALS[them.looking_for].together
        : them.looking_for
          ? `${them.name}: ${GOALS[them.looking_for].label.toLowerCase()}`
          : `${them.name} hasn’t said yet`,
    lifestyle: lifestyle.length ? lifestyle.slice(0, 2).join(' · ') : 'Different answers on kids and habits',
    interests: interests ?? 'No interests in common yet',
    prompts:
      score.shared_prompts > 1
        ? `${score.shared_prompts} of the same prompts`
        : score.shared_prompts === 1
          ? 'You answered the same prompt'
          : score.prompts > 0
            ? 'Some of the same words in your answers'
            : 'Nothing in common here yet',
  }
}
