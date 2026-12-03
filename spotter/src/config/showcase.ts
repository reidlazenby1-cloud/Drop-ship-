import { compatBreakdown, matchReasons, type Habit, type KidsPlan, type RelationshipGoal } from '@/lib/compat'

/**
 * Fictional people used on the website (hero, Same Page demo) and in the share image.
 * Interest ids match the catalog in supabase/migrations/20261202000300_catalog_data.sql.
 */
export type ShowcasePerson = {
  name: string
  age: number
  city: string
  initial: string
  /** CSS gradient for the avatar (no stock photos of real people on the site). */
  tint: string
  looking_for: RelationshipGoal
  kids: KidsPlan
  drinking: Habit
  smoking: Habit
  interests: string[]
  prompt: { prompt: string; answer: string }
  /** Prompt ids answered and distinctive words used, for the prompts part of the score. */
  promptIds?: string[]
  terms?: string[]
}

export const SHOWCASE_INTERESTS: Record<string, { label: string; emoji: string }> = {
  hiking: { label: 'Hiking', emoji: '🥾' },
  live_music: { label: 'Live music', emoji: '🎶' },
  dogs: { label: 'Dogs', emoji: '🐶' },
  coffee: { label: 'Coffee', emoji: '☕' },
  cooking: { label: 'Cooking', emoji: '🍳' },
  travel: { label: 'Travel', emoji: '✈️' },
  tacos: { label: 'Tacos', emoji: '🌮' },
  reading: { label: 'Reading', emoji: '📚' },
  yoga: { label: 'Yoga', emoji: '🧘' },
  board_games: { label: 'Board games', emoji: '🎲' },
  movies: { label: 'Movies', emoji: '🎬' },
  running: { label: 'Running', emoji: '🏃' },
  wine: { label: 'Wine', emoji: '🍷' },
  gaming: { label: 'Gaming', emoji: '🎮' },
  nightlife: { label: 'Nightlife', emoji: '🌃' },
  festivals: { label: 'Festivals', emoji: '🎪' },
  cats: { label: 'Cats', emoji: '🐱' },
  baking: { label: 'Baking', emoji: '🧁' },
}

export const showcaseInterestLabel = (id: string) => SHOWCASE_INTERESTS[id]?.label ?? id

/** "You" in the hero and the share image. */
export const SHOWCASE_YOU = {
  name: 'You',
  initial: 'Y',
  tint: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
  looking_for: 'long_term',
  kids: 'want',
  drinking: 'sometimes',
  smoking: 'never',
  interests: ['hiking', 'live_music', 'dogs', 'coffee', 'cooking', 'travel'],
  promptIds: ['first_date', 'typical_sunday', 'win_me_over'],
  terms: ['tacos', 'walk', 'music', 'sunday', 'market'],
} as const satisfies Omit<ShowcasePerson, 'age' | 'city' | 'prompt'>

/** People in the Same Page demo; the first one is the hero card. */
export const SHOWCASE_PEOPLE: ShowcasePerson[] = [
  {
    name: 'Maya',
    age: 29,
    city: 'Austin',
    initial: 'M',
    tint: 'linear-gradient(135deg, #fb7190, #f5b70a)',
    looking_for: 'long_term',
    kids: 'want',
    drinking: 'sometimes',
    smoking: 'never',
    interests: ['hiking', 'live_music', 'dogs', 'tacos', 'reading', 'yoga'],
    prompt: { prompt: 'My ideal first date', answer: 'Tacos, then a long walk to wherever the live music is.' },
    promptIds: ['first_date', 'happy_place', 'two_truths'],
    terms: ['tacos', 'walk', 'music', 'porch', 'books'],
  },
  {
    name: 'Jordan',
    age: 31,
    city: 'Denver',
    initial: 'J',
    tint: 'linear-gradient(135deg, #34d399, #3b82f6)',
    looking_for: 'figuring_out',
    kids: 'not_sure',
    drinking: 'often',
    smoking: 'never',
    interests: ['board_games', 'movies', 'coffee', 'running', 'wine'],
    prompt: { prompt: 'My most controversial food take', answer: 'Breakfast for dinner beats dinner for dinner.' },
  },
  {
    name: 'Sam',
    age: 27,
    city: 'Chicago',
    initial: 'S',
    tint: 'linear-gradient(135deg, #f43f68, #8b5cf6)',
    looking_for: 'short_term',
    kids: 'dont_want',
    drinking: 'often',
    smoking: 'sometimes',
    interests: ['nightlife', 'festivals', 'gaming', 'travel'],
    prompt: {
      prompt: 'Two truths and a lie',
      answer: "I've met a movie star. I can juggle. I've never seen Star Wars.",
    },
  },
]

type ScoreSide = {
  looking_for: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
  interests: readonly string[]
  promptIds?: readonly string[]
  terms?: readonly string[]
}

/** Same Page score for two showcase people, computed exactly like the app does. */
export function showcaseScore(a: ScoreSide, b: ScoreSide) {
  const input = (p: ScoreSide) => ({
    goal: p.looking_for,
    kids: p.kids,
    drinking: p.drinking,
    smoking: p.smoking,
    interests: [...p.interests],
    promptIds: [...(p.promptIds ?? [])],
    terms: [...(p.terms ?? [])],
  })
  const score = compatBreakdown(input(a), input(b))
  return { score, reasons: matchReasons(a, b, score, showcaseInterestLabel) }
}
