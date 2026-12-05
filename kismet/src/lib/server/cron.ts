import 'server-only'
import { timingSafeEqual } from 'node:crypto'
import { optionalServerEnv } from '@/lib/env'

/** True when the request carries `Authorization: Bearer <CRON_SECRET>` (constant-time compare). */
export function isCronRequest(request: Request) {
  const secret = optionalServerEnv('CRON_SECRET')
  if (!secret) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const received = Buffer.from(request.headers.get('authorization') ?? '')
  return expected.length === received.length && timingSafeEqual(expected, received)
}
