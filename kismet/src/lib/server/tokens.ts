import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { serverEnv } from '@/lib/env'

/**
 * What an unsubscribe link turns off: match or message emails (profiles.email_on_*), a lifecycle switch
 * (lifecycle_preferences: the likes roundup, your-turn reminders, catch-up emails), or every email ('all').
 */
export const EMAIL_KINDS = ['match', 'message', 'all', 'likes_digest', 'reminders', 'winback'] as const
export type EmailKind = (typeof EMAIL_KINDS)[number]

export function isEmailKind(value: unknown): value is EmailKind {
  return typeof value === 'string' && (EMAIL_KINDS as readonly string[]).includes(value)
}

function sign(value: string) {
  return createHmac('sha256', serverEnv('APP_SECRET')).update(value).digest('base64url')
}

/** Signed, non-expiring token for one-click unsubscribe links (RFC 8058). */
export function unsubscribeToken(userId: string, kind: EmailKind): string {
  const payload = `${userId}:${kind}`
  return Buffer.from(`${payload}:${sign(payload)}`).toString('base64url')
}

export function verifyUnsubscribeToken(token: string): { userId: string; kind: EmailKind } | null {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8')
    const [userId, kind, signature] = decoded.split(':')
    if (!userId || !signature || !isEmailKind(kind)) return null
    const expected = Buffer.from(sign(`${userId}:${kind}`))
    const received = Buffer.from(signature)
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null
    return { userId, kind }
  } catch {
    return null
  }
}
