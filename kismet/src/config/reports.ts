import type { Database } from '@/lib/supabase/database.types'

export type ReportReason = Database['public']['Enums']['report_reason']

/** Report reasons in the order members see them. Shared by the report dialog and the admin tools. */
export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'fake_profile', label: 'Fake profile or catfish' },
  { value: 'underage', label: 'Might be under 18' },
  { value: 'harassment', label: 'Harassment or threats' },
  { value: 'inappropriate_content', label: 'Nudity or sexual content' },
  { value: 'spam_scam', label: 'Spam, scam or selling something' },
  { value: 'hate_speech', label: 'Hate speech' },
  { value: 'offline_behavior', label: 'Something happened in person' },
  { value: 'other', label: 'Something else' },
]

export const REPORT_REASON_LABEL: Record<string, string> = Object.fromEntries(
  REPORT_REASONS.map((r) => [r.value, r.label]),
)
