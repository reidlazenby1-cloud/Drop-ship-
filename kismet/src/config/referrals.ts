/**
 * The referral program's numbers. The database is the source of truth (private.referral_rules() in
 * supabase/migrations/20261206000200_referrals.sql): it grants the rewards and returns these values to the
 * Invite screen and the invite page. This copy is for places that render without asking the database (the
 * small prompts on Likes and Matches). src/config/referrals.test.ts fails if the two drift apart.
 */
export type ReferralRules = {
  invitee_stars: number
  inviter_stars: number
  verified_boosts: number
  monthly_cap: number
  reversal_days: number
  cookie_days: number
}

export const REFERRAL_RULES: ReferralRules = {
  invitee_stars: 3,
  inviter_stars: 3,
  verified_boosts: 1,
  monthly_cap: 10,
  reversal_days: 14,
  cookie_days: 30,
}

/** 10 characters, lowercase, without look-alikes (no i, l, o, 0 or 1). */
export const INVITE_CODE_PATTERN = /^[a-hjkmnp-z2-9]{10}$/

/** Normalizes a code from a URL or cookie, or returns null when it can't be one. */
export function normalizeInviteCode(raw: string | null | undefined): string | null {
  const code = (raw ?? '').trim().toLowerCase()
  return INVITE_CODE_PATTERN.test(code) ? code : null
}

export function invitePath(code: string) {
  return `/i/${code}`
}

/** "3 stars", "1 boost". */
export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

/** "you both get 3 stars", or "they get 3 stars and you get 5" if the two rewards ever differ. */
export function rewardSummary(rules: ReferralRules) {
  return rules.invitee_stars === rules.inviter_stars
    ? `you both get ${plural(rules.inviter_stars, 'star')}`
    : `they get ${plural(rules.invitee_stars, 'star')} and you get ${plural(rules.inviter_stars, 'star')}`
}
