import type { Database } from '@/lib/supabase/database.types'

export type TrainingFocus = Database['public']['Enums']['training_focus']
export type TrainingWindow = Database['public']['Enums']['training_window']
export type TrainingLevel = Database['public']['Enums']['training_level']
export type Gender = Database['public']['Enums']['gender']

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export const DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

/** Plate colors: each training focus gets a bumper-plate color so a split reads at a glance. */
export const FOCUS: Record<TrainingFocus, { label: string; short: string; color: string; ink: string }> = {
  push: { label: 'Push', short: 'Push', color: '#E5342B', ink: '#ffffff' },
  chest: { label: 'Chest', short: 'Chest', color: '#E5342B', ink: '#ffffff' },
  shoulders: { label: 'Shoulders', short: 'Delts', color: '#F97316', ink: '#ffffff' },
  arms: { label: 'Arms', short: 'Arms', color: '#F97316', ink: '#ffffff' },
  pull: { label: 'Pull', short: 'Pull', color: '#2F6FEB', ink: '#ffffff' },
  back: { label: 'Back', short: 'Back', color: '#2F6FEB', ink: '#ffffff' },
  upper: { label: 'Upper', short: 'Upper', color: '#8B5CF6', ink: '#ffffff' },
  legs: { label: 'Legs', short: 'Legs', color: '#F5C518', ink: '#0b0b0c' },
  lower: { label: 'Lower', short: 'Lower', color: '#F5C518', ink: '#0b0b0c' },
  glutes: { label: 'Glutes', short: 'Glutes', color: '#F59E0B', ink: '#0b0b0c' },
  full_body: { label: 'Full body', short: 'Full', color: '#D4FF3A', ink: '#0b0b0c' },
  core: { label: 'Core', short: 'Core', color: '#14B8A6', ink: '#ffffff' },
  cardio: { label: 'Cardio', short: 'Cardio', color: '#22A55A', ink: '#ffffff' },
  hiit: { label: 'HIIT', short: 'HIIT', color: '#22A55A', ink: '#ffffff' },
  run: { label: 'Run', short: 'Run', color: '#16A34A', ink: '#ffffff' },
  sport: { label: 'Sport', short: 'Sport', color: '#06B6D4', ink: '#0b0b0c' },
  mobility: { label: 'Mobility', short: 'Mob', color: '#EC4899', ink: '#ffffff' },
  skill: { label: 'Skill work', short: 'Skill', color: '#6366F1', ink: '#ffffff' },
  rest: { label: 'Rest', short: 'Rest', color: 'transparent', ink: 'currentColor' },
}

export const FOCUS_ORDER: TrainingFocus[] = [
  'push',
  'pull',
  'legs',
  'upper',
  'lower',
  'full_body',
  'chest',
  'back',
  'shoulders',
  'arms',
  'glutes',
  'core',
  'cardio',
  'hiit',
  'run',
  'sport',
  'mobility',
  'skill',
  'rest',
]

export const WINDOWS: Record<TrainingWindow, { label: string; time: string; crew: string }> = {
  early: { label: 'Before sunrise', time: '4–7am', crew: '5am crew' },
  morning: { label: 'Morning', time: '7–10am', crew: 'morning crew' },
  midday: { label: 'Lunch break', time: '10am–2pm', crew: 'lunch-break crew' },
  afternoon: { label: 'Afternoon', time: '2–5pm', crew: 'afternoon crew' },
  evening: { label: 'After work', time: '5–8pm', crew: 'after-work crew' },
  late: { label: 'Night owl', time: '8pm+', crew: 'night-owl crew' },
}
export const WINDOW_ORDER: TrainingWindow[] = ['early', 'morning', 'midday', 'afternoon', 'evening', 'late']

export const LEVELS: Record<TrainingLevel, { label: string; hint: string }> = {
  new: { label: 'New to it', hint: 'Under a year in, learning fast' },
  consistent: { label: 'Consistent', hint: 'Show up every week' },
  advanced: { label: 'Advanced', hint: 'Programmed, tracked, serious' },
  competitor: { label: 'Competitor', hint: 'Meets, races, comps' },
}
export const LEVEL_ORDER: TrainingLevel[] = ['new', 'consistent', 'advanced', 'competitor']

export const SPLIT_PRESETS: { id: string; label: string; split: TrainingFocus[] }[] = [
  { id: 'ppl', label: 'PPL ×2', split: ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'rest'] },
  { id: 'ul', label: 'Upper / Lower', split: ['upper', 'lower', 'rest', 'upper', 'lower', 'rest', 'rest'] },
  { id: 'bro', label: 'Bro split', split: ['chest', 'back', 'shoulders', 'legs', 'arms', 'rest', 'rest'] },
  { id: 'fb', label: 'Full body ×3', split: ['full_body', 'rest', 'full_body', 'rest', 'full_body', 'rest', 'rest'] },
  { id: 'hybrid', label: 'Hybrid', split: ['lower', 'run', 'upper', 'hiit', 'full_body', 'run', 'rest'] },
  { id: 'runner', label: 'Runner', split: ['run', 'lower', 'run', 'mobility', 'run', 'run', 'rest'] },
]

export const GENDERS: { value: Gender; label: string; plural: string }[] = [
  { value: 'woman', label: 'Woman', plural: 'Women' },
  { value: 'man', label: 'Man', plural: 'Men' },
  { value: 'nonbinary', label: 'Nonbinary', plural: 'Nonbinary people' },
]

export type SyncFacts = {
  sameDays: { day: string; focus: TrainingFocus }[]
  sharedRest: string[]
  sameWindow: TrainingWindow | null
  sharedStyles: string[]
}

/** Human-readable facts behind a Split Sync score (the number itself comes from the database). */
export function syncFacts(
  mine: { split: TrainingFocus[]; window: TrainingWindow | null; styles: string[] },
  theirs: { split: TrainingFocus[]; window: TrainingWindow | null; styles: string[] },
): SyncFacts {
  const sameDays: SyncFacts['sameDays'] = []
  const sharedRest: string[] = []
  if (mine.split.length === 7 && theirs.split.length === 7) {
    for (let i = 0; i < 7; i++) {
      const a = mine.split[i]!
      const b = theirs.split[i]!
      if (a === 'rest' && b === 'rest') sharedRest.push(DAYS[i]!)
      else if (a === b) sameDays.push({ day: DAYS[i]!, focus: a })
    }
  }
  return {
    sameDays,
    sharedRest,
    sameWindow: mine.window && mine.window === theirs.window ? mine.window : null,
    sharedStyles: mine.styles.filter((s) => theirs.styles.includes(s)),
  }
}

/** The one-liner shown on a card: the most compelling Split Sync fact. */
export function syncHeadline(facts: SyncFacts): string | null {
  const legDay = facts.sameDays.find((d) => d.focus === 'legs' || d.focus === 'lower')
  if (legDay) return `Leg day twins on ${legDay.day}`
  if (facts.sameDays.length >= 3) return `Same session ${facts.sameDays.length} days a week`
  if (facts.sharedRest.length > 0 && facts.sameWindow) {
    return `Both ${WINDOWS[facts.sameWindow].crew}, both rest ${facts.sharedRest[0]}`
  }
  if (facts.sharedRest.length > 0) return `You both rest ${facts.sharedRest.join(' & ')}. Date night's open.`
  if (facts.sameWindow) return `Both in the ${WINDOWS[facts.sameWindow].crew}`
  if (facts.sameDays.length > 0)
    return `Same ${FOCUS[facts.sameDays[0]!.focus].label.toLowerCase()} day on ${facts.sameDays[0]!.day}`
  return null
}

export function scoreTier(total: number): { label: string; tone: 'volt' | 'default' | 'muted' } {
  if (total >= 85) return { label: 'Superset material', tone: 'volt' }
  if (total >= 70) return { label: 'Strong sync', tone: 'volt' }
  if (total >= 50) return { label: 'Solid sync', tone: 'default' }
  return { label: 'Different splits', tone: 'muted' }
}
