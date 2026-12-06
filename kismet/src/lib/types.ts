import type { CompatScore, Gender, Habit, KidsPlan, RelationshipGoal } from '@/lib/compat'

export type { CompatScore }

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
  looking_for: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
  active_recently: boolean
  /** Passed selfie verification. */
  verified?: boolean
  photos: CardPhoto[]
  prompts: CardPrompt[]
  score: CompatScore | null
  superliked_you?: boolean
  /** Joined in the last 72 hours (discovery gives new members a head start). */
  new_here?: boolean
  match_id?: string | null
  my_swipe?: 'pass' | 'like' | 'superlike' | null
  is_self?: boolean
}

/** What the client needs about the viewer to explain scores and format distances. */
export type ViewerSummary = {
  id: string
  name: string
  looking_for: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
  interests: string[]
  distance_unit: 'mi' | 'km'
  thumb_url: string | null
}

/** Daily likes and weekly stars per tier, from app_config (admins can change them). */
export type Allowances = { free_likes: number; free_stars: number; plus_stars: number; select_stars: number }

export type MemberTier = 'free' | 'plus' | 'select'

export type Entitlements = {
  tier: MemberTier
  premium: boolean
  likes_limit: number | null
  likes_left: number | null
  likes_reset_at: string | null
  superlikes_limit: number
  superlikes_left: number
  superlikes_reset_at: string | null
  /** Purchased stars and boosts (also counted in superlikes_left). */
  star_credits: number
  boost_credits: number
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
      /** Sent by a Select member; these are sorted first. Not shown, so no one sees who pays. */
      priority?: boolean
    }
  | { locked: true; action: 'like' | 'superlike'; created_at: string; blur: string | null }

export type MiniCard = {
  id: string
  name: string
  age: number
  thumb_path: string | null
  blur: string | null
  status: string
  verified?: boolean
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

/** Today's picks (get_daily_picks). Locked teasers carry only a score and a blur placeholder. */
export type DailyPick = ProfileCard & { position: number }
export type LockedPick = { position: number; score: number; blur: string | null }
export type DailyPicks = {
  day: string
  next_at: string
  premium: boolean
  tier: MemberTier
  unlocked: number
  picks: DailyPick[]
  locked: LockedPick[]
}
