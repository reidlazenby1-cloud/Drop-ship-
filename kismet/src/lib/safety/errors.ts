import { friendlyError } from '@/lib/errors'

/** Copy for the safety features' database errors; everything else falls through to friendlyError. */
export const SAFETY_ERROR_COPY: Record<string, string> = {
  invalid_place: 'Add where you’re meeting (2 to 120 characters).',
  notes_too_long: 'Keep notes under 500 characters.',
  invalid_date_time: 'Share plans for the next two days. Pick a time between 12 hours ago and 2 days from now.',
  invalid_time_zone: 'We couldn’t read your time zone. Check your device settings and try again.',
  too_many_shares: 'You already have 3 live links for this date. Turn one off first.',
  share_not_found: 'That link is already gone.',
  rate_limited: 'You’ve made a lot of links today. Try again tomorrow.',
  reason_required: 'Write a reason the member can understand (at least 10 characters).',
  reason_too_long: 'Keep the reason under 500 characters and the note under 1,000.',
  already_restricted: 'This member is already restricted.',
  already_banned: 'This member is already banned.',
  cannot_moderate_self: 'You can’t moderate your own account.',
  invalid_action: 'That action isn’t available.',
  user_not_found: 'That member no longer exists.',
}

function code(error: unknown): string | null {
  if (!error || typeof error !== 'object' || !('message' in error)) return typeof error === 'string' ? error : null
  return String((error as { message: unknown }).message)
}

export function safetyError(error: unknown): string {
  const raw = code(error)
  return (raw && SAFETY_ERROR_COPY[raw]) || friendlyError(error)
}
