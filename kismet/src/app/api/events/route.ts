import { NextResponse, type NextRequest } from 'next/server'
import { getApiUser, jsonError } from '@/lib/server/api'
import { createAdminClient } from '@/lib/supabase/admin'
import { EVENT_LIMITS, isSameOriginRequest, parseClientEvents } from '@/lib/analytics/events'
import { SITE_URL } from '@/config/brand'

/**
 * First-party client events (src/lib/analytics/client.ts sends them with sendBeacon). Only the
 * allowlist in src/lib/analytics/events.ts is accepted, for the signed-in member, same-origin only,
 * at most 20 events and 8 KB a request; the database adds a per-member rate limit (60 a minute,
 * 600 an hour). Events are attributed to the session's member, never to anything in the body.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request.headers, request.url, SITE_URL)) return jsonError(403, 'forbidden')
  const type = request.headers.get('content-type') ?? ''
  if (type.split(';')[0]!.trim().toLowerCase() !== 'application/json') {
    return jsonError(415, 'unsupported_media_type', 'Send application/json.')
  }
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > EVENT_LIMITS.bodyBytes) return jsonError(413, 'too_large')

  const auth = await getApiUser()
  if (!auth) return jsonError(401, 'unauthorized')

  const text = await readLimited(request, EVENT_LIMITS.bodyBytes)
  if (text === null) return jsonError(413, 'too_large')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return jsonError(400, 'invalid_body')
  }
  const parsed = parseClientEvents(body)
  if (!parsed.ok) return jsonError(400, parsed.error)

  const { data, error } = await createAdminClient().rpc('track_client_events', {
    p_user: auth.userId,
    p_events: parsed.events,
  })
  if (error) {
    if (error.message.includes('rate_limited')) {
      const response = jsonError(429, 'rate_limited', 'Too many events. Try again in a minute.')
      response.headers.set('Retry-After', '60')
      return response
    }
    console.error('[analytics] client events not recorded:', error.message)
    return jsonError(503, 'unavailable')
  }
  return NextResponse.json({ accepted: data }, { status: 202, headers: { 'Cache-Control': 'no-store' } })
}

/** Reads the body as text, giving up (null) as soon as it passes `limit` bytes. */
async function readLimited(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}
