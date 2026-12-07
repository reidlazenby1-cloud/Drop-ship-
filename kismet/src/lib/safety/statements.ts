import { brand } from '@/config/brand'

/** A statement of reasons (DSA Art. 17), as public.moderation_statements stores it. */
export type ModerationStatement = {
  id?: string
  decision: StatementDecision
  category: StatementCategory
  summary: string
  facts: string
  ground: 'terms' | 'law'
  ground_detail: string
  automated_detection: boolean
  automated_decision: boolean
  scope: string
  ends_at: string | null
  created_at: string
}

export type StatementDecision =
  | 'visibility_restriction'
  | 'restriction_lifted'
  | 'warning'
  | 'account_suspension'
  | 'account_ban'
  | 'content_removal'
  | 'feature_restriction'

export type StatementCategory =
  'scam_fraud' | 'spam' | 'fake_profile' | 'harassment' | 'hate' | 'inappropriate_content' | 'minor_safety' | 'other'

export const DECISION_LABELS: Record<StatementDecision, string> = {
  visibility_restriction: 'Profile hidden from discovery',
  restriction_lifted: 'Restriction lifted',
  warning: 'Warning',
  account_suspension: 'Account suspended',
  account_ban: 'Account closed',
  content_removal: 'Content removed',
  feature_restriction: 'Feature removed',
}

export const CATEGORY_LABELS: Record<StatementCategory, string> = {
  scam_fraud: 'Scams and fraud',
  spam: 'Spam and automated activity',
  fake_profile: 'Fake profiles and impersonation',
  harassment: 'Harassment',
  hate: 'Hate speech',
  inappropriate_content: 'Inappropriate content',
  minor_safety: 'Safety of minors',
  other: 'Community Guidelines',
}

/** How the decision was made, in the words DSA Art. 17(3)(c) asks for. */
export function automationLine(s: Pick<ModerationStatement, 'automated_detection' | 'automated_decision'>): string {
  if (s.automated_decision) return 'Detected and decided by automated systems.'
  if (s.automated_detection) return 'Detected by automated systems and decided by a person on our team.'
  return 'Decided by a person on our team.'
}

export function groundLine(s: Pick<ModerationStatement, 'ground' | 'ground_detail'>): string {
  return s.ground === 'law' ? `The law, and our ${s.ground_detail}` : `Our ${s.ground_detail}`
}

/** Redress, DSA Art. 17(3)(f): internal complaint, out-of-court settlement, courts. */
export const REDRESS = `Think we got it wrong? Reply to ${brand.safetyEmail} within six months and a person who wasn't involved will review it. If you're in the EU, you can also go to a certified out-of-court dispute settlement body or to court.`
