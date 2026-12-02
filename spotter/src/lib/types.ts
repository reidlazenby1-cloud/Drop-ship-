import type { TrainingFocus, TrainingLevel, TrainingWindow, Gender } from '@/lib/training'

export type CardPhoto = {
  id: string
  path: string
  thumb_path: string
  blur: string
  width: number
  height: number
  status: 'pending' | 'approved' | 'rejected'
}

export type CardPrompt = { prompt_id: string; prompt: string; answer: string }

export type CompatScore = {
  total: number
  sync: number
  interests: number
  prompts: number
  same_days: number
  related_days: number
  shared_rest: number
  shared_interests: number
  shared_prompts: number
}

/** The safe shape returned by the database for another member (never DOB, email or coordinates). */
export type ProfileCard = {
  id: string
  name: string
  age: number
  gender: Gender
  gender_identity: string | null
  city: string | null
  distance_km: number | null
  height_cm: number | null
  job_title: string | null
  interests: string[]
  split: TrainingFocus[]
  train_window: TrainingWindow | null
  train_styles: string[]
  train_level: TrainingLevel | null
  active_recently: boolean
  photos: CardPhoto[]
  prompts: CardPrompt[]
  score: CompatScore | null
  superliked_you?: boolean
  match_id?: string | null
  my_swipe?: 'pass' | 'like' | 'superlike' | null
  is_self?: boolean
}

/** What the client needs about the viewer to explain scores and format distances. */
export type ViewerSummary = {
  id: string
  name: string
  split: TrainingFocus[]
  train_window: TrainingWindow | null
  train_styles: string[]
  interests: string[]
  distance_unit: 'mi' | 'km'
  thumb_url: string | null
}

/** Daily allowances from app_config (admins can change them). */
export type Allowances = { free_likes: number; free_superlikes: number; max_superlikes: number }

export type Entitlements = {
  premium: boolean
  likes_limit: number | null
  likes_left: number | null
  likes_reset_at: string | null
  superlikes_limit: number
  superlikes_left: number
  superlikes_reset_at: string | null
  boost_active_until: string | null
  boost_available_at: string | null
  allowances: Allowances
  subscription: {
    status: string | null
    plan: string | null
    current_period_end: string | null
    cancel_at_period_end: boolean
  } | null
}

export type SwipeResult =
  | { status: 'ok' }
  | { status: 'already_swiped' }
  | { status: 'match'; match_id: string }
  | { status: 'limit_reached'; kind: 'like' | 'superlike'; resets_at: string }

export type LikeItem =
  | {
      locked: false
      action: 'like' | 'superlike'
      comment: string | null
      liked:
        | { kind: 'photo'; photo_id: string; thumb_path: string; blur: string }
        | { kind: 'prompt'; prompt_id: string; prompt: string; answer: string }
        | null
      created_at: string
      profile: ProfileCard
    }
  | { locked: true; action: 'like' | 'superlike'; created_at: string; blur: string | null }

export type MiniCard = {
  id: string
  name: string
  age: number
  thumb_path: string | null
  blur: string | null
  status: string
}

export type MatchListItem = {
  match_id: string
  created_at: string
  last_message_at: string | null
  preview: string | null
  last_sender_is_me: boolean
  unread_count: number
  other: MiniCard
}
