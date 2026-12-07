import type { ReferralRules } from '@/config/referrals'

/** get_my_invite(): the Invite screen. Counts only; members never learn who joined. */
export type MyInvite = {
  code: string
  show_photo: boolean
  rules: ReferralRules
  progress: {
    /** Distinct browsers that opened the link (each counted once a month). */
    opened: number
    /** Accounts created through the link. */
    joined: number
    /** Of those, finished their profile. */
    finished: number
    /** Invites that earned you stars (and weren't taken back). */
    rewarded: number
    /** Rewarded this calendar month (UTC), against the monthly cap. */
    this_month: number
    /** Rewards taken back after a guidelines ban within the reversal window. */
    reversed: number
  }
  earned: { stars: number; boosts: number }
  month_resets_at: string
  referred_by: { name: string | null; status: string; stars: number } | null
}

/** admin_referral_summary(user) */
export type AdminReferralSummary = {
  code: string | null
  show_photo: boolean
  opened: number
  referred_by: {
    inviter_id: string | null
    name: string | null
    status: string
    status_reason: string | null
    joined_at: string
    qualified_at: string | null
  } | null
  totals: { joined: number; pending: number; rewarded: number; capped: number; ineligible: number; reversed: number }
  earned: { stars: number; boosts: number }
  invitees: {
    invitee_id: string | null
    name: string | null
    profile_status: string | null
    status: string
    status_reason: string | null
    joined_at: string
    qualified_at: string | null
    boost_reward_at: string | null
  }[]
}

/** admin_top_referrers(days, limit) */
export type TopReferrers = {
  days: number
  totals: {
    joined: number
    finished: number
    rewarded: number
    capped: number
    ineligible: number
    reversed: number
    inviters: number
  }
  granted: { stars: number; boosts: number }
  referrers: {
    id: string
    display_name: string | null
    email: string
    status: string
    city_label: string | null
    thumb_path: string | null
    opened: number
    joined: number
    finished: number
    rewarded: number
    capped: number
    reversed: number
    last_joined_at: string
  }[]
}
