import { brand } from '@/config/brand'

/** Brand-voice copy for errors raised by database functions (`raise exception '<code>'`). */
const ERROR_COPY: Record<string, string> = {
  not_authenticated: 'Your session timed out. Sign in again.',
  profile_missing: 'We could not find your profile. Sign out and back in.',
  account_not_active: "Your account can't do that right now.",
  underage: `${brand.name} is for adults 18 and over.`,
  signup_blocked: "We can't create an account with this email.",
  signup_rate_limited: 'Signups are busy right now. Try again in a minute.',
  birthdate_locked: "Your birthday is locked in. If it's wrong, contact support.",
  birthdate_invalid: "That birthday doesn't look right.",
  display_name_not_allowed: "Let's keep names clean. Use your real first name.",
  blocked_language: `That language isn't allowed on ${brand.name}. Ever.`,
  profile_contact_info: 'No links, emails or phone numbers on your profile. Save it for the chat.',
  first_message_link: 'Links and contact info unlock once they reply. Keep it in the app for now.',
  first_message_profanity: 'Clean opener only. Save the trash talk for after they reply.',
  first_message_image: 'Photos unlock once they reply.',
  comment_too_long: 'Keep the comment under 150 characters.',
  rate_limited: "Easy there, you're going too fast. Take a breath and try again in a minute.",
  photo_limit: 'Six photos max. Delete one to add another.',
  photo_minimum: 'You need at least 3 photos. Add one before deleting this one.',
  photo_not_found: 'That photo is already gone.',
  invalid_photo_order: 'Something got out of sync. Refresh and try again.',
  prompts_need_three: 'Answer three prompts.',
  prompts_must_differ: 'Pick three different prompts.',
  prompt_answer_length: 'Answers need 2 to 200 characters.',
  prompt_not_found: 'That prompt is no longer available. Pick another.',
  interests_min: 'Pick at least 3 interests.',
  interests_max: 'Ten interests max. Narrow it down.',
  looking_for_required: "Choose what you're looking for first.",
  gender_required: 'Pick how you identify.',
  show_me_required: 'Pick who you want to see.',
  city_not_found: "We couldn't find that city. Try the search.",
  onboarding_incomplete: 'A few steps are still missing.',
  profile_unavailable: 'That profile is no longer available.',
  invalid_target: 'That profile is no longer available.',
  match_unavailable: 'This conversation is no longer available.',
  empty_message: 'Say something first.',
  message_too_long: 'Keep messages under 2,000 characters.',
  invalid_image: 'That image could not be sent.',
  invalid_photo: 'That photo is no longer on their profile.',
  invalid_prompt: 'That prompt is no longer on their profile.',
  forbidden: "You don't have access to that.",
  already_verified: "You're already verified.",
  verification_pending: 'Your selfie is already with our team. Hang tight.',
  verification_expired: 'That pose timed out. Start again for a fresh one.',
  verification_not_open: 'Start a new verification to get a pose.',
  verification_not_found: 'Start a new verification to get a pose.',
  verification_not_pending: 'Someone already reviewed this one.',
  reason_required: 'Pick a reason.',
  not_verified: "This member isn't verified.",
}

export function friendlyError(error: unknown, fallback = 'Dropped the bar. Try that again.'): string {
  const raw =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : ''
  if (!raw) return fallback
  const code = raw.trim()
  if (ERROR_COPY[code]) return ERROR_COPY[code]
  const match = Object.keys(ERROR_COPY).find((key) => code.includes(key))
  return match ? ERROR_COPY[match] : fallback
}

export function errorCode(error: unknown): string | null {
  const raw =
    error && typeof error === 'object' && 'message' in error ? String((error as { message: unknown }).message) : ''
  return Object.keys(ERROR_COPY).find((key) => raw.includes(key)) ?? null
}
