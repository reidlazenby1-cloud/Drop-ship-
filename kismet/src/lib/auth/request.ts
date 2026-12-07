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
  // Relative paths only. Browsers strip tabs and newlines from URLs, so "/\t/evil.com" would become
  // "//evil.com": reject control characters and whitespace as well as "//" and "/\".
  if (!next || !/^\/(?![/\\])/.test(next) || /[\s\u0000-\u001f\u007f]/.test(next)) return fallback
  return next
}
