import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { serverEnv } from '@/lib/env'

export type EmailKind = 'match' | 'message' | 'all'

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
    if (!userId || !kind || !signature || !['match', 'message', 'all'].includes(kind)) return null
    const expected = Buffer.from(sign(`${userId}:${kind}`))
    const received = Buffer.from(signature)
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null
    return { userId, kind: kind as EmailKind }
  } catch {
    return null
  }
}
