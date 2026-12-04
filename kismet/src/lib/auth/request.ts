import 'server-only'
import { headers } from 'next/headers'
import { createHash } from 'node:crypto'

export async function getClientIp(): Promise<string> {
  const h = await headers()
  const forwarded = h.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]!.trim()
  return h.get('x-real-ip') ?? 'unknown'
}

export function hashForBucket(value: string): string {
  return createHash('sha256').update(value.toLowerCase().trim()).digest('hex').slice(0, 32)
}

/** Only allow same-site relative redirects. */
export function safeNext(next: string | null | undefined, fallback = '/discover'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  return next
}
