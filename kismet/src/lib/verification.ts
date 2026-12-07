/**
 * Photo verification: the poses the server hands out (private.verification_poses) and what members and
 * moderators see for each state.
 */

export type PoseId = 'peace_sign' | 'thumbs_up' | 'open_palm' | 'point_up' | 'call_me' | 'ok_sign'

export const POSES: Record<PoseId, { emoji: string; title: string; how: string }> = {
  peace_sign: { emoji: '✌️', title: 'Peace sign', how: 'Hold a peace sign next to your face.' },
  thumbs_up: { emoji: '👍', title: 'Thumbs up', how: 'Give a thumbs up beside your chin.' },
  open_palm: { emoji: '👋', title: 'Open hand', how: 'Hold your open hand up beside your face.' },
  point_up: { emoji: '☝️', title: 'Point up', how: 'Point one finger straight up next to your face.' },
  call_me: { emoji: '🤙', title: 'Call me', how: 'Make a “call me” hand by your ear.' },
  ok_sign: { emoji: '👌', title: 'OK sign', how: 'Make an OK sign next to your cheek.' },
}

export function poseFor(id: string | null | undefined) {
  return (id && id in POSES ? POSES[id as PoseId] : null) ?? POSES.peace_sign
}

export type VerificationState =
  | { status: 'none' }
  | { status: 'awaiting_photo'; id: string; pose: PoseId; expires_at: string }
  | { status: 'pending'; submitted_at: string }
  | { status: 'approved'; verified_at: string }
  | { status: 'rejected'; reason: string | null; reviewed_at: string }

/** Why a moderator turns a selfie down. Shown to the member, so each one says what to fix. */
export const VERIFICATION_REJECT_REASONS = [
  'The pose doesn’t match',
  'Your face isn’t clearly visible',
  'It doesn’t look like the person in your photos',
  'It’s a photo of a screen or a printout',
  'More than one person is in the photo',
] as const
