import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getApiUser, jsonError } from '@/lib/server/api'
import { BODY_TOO_LARGE, readJsonBody } from '@/lib/server/body'
import { isAllowedPushEndpoint } from '@/lib/push'
import { isProduction } from '@/lib/env'

const subscriptionSchema = z.object({
  endpoint: z.string().max(1024),
  keys: z.object({ p256dh: z.string().min(16).max(128), auth: z.string().min(8).max(64) }),
})
const removeSchema = z.object({ endpoint: z.string().max(1024) })

/** A subscription is an endpoint URL and two short keys: a few hundred bytes. */
const MAX_BODY_BYTES = 8 * 1024

/**
 * Saves this device's push subscription for the signed-in member. Called by the app when the member
 * turns notifications on, on each visit (so a shared device follows whoever signed in last), and by the
 * service worker when the browser rotates the subscription.
 */
export async function POST(request: Request) {
  const user = await getApiUser()
  if (!user) return jsonError(401, 'not_authenticated')
  const body = await readJsonBody(request, MAX_BODY_BYTES)
  if (body === BODY_TOO_LARGE) return jsonError(413, 'payload_too_large')
  const parsed = subscriptionSchema.safeParse(body)
  if (!parsed.success) return jsonError(400, 'invalid_subscription')
  const { endpoint, keys } = parsed.data
  // Local endpoints only pass this check in development; the database only accepts real push services.
  if (!isAllowedPushEndpoint(endpoint, { allowLocal: !isProduction })) return jsonError(400, 'invalid_push_endpoint')

  const { error } = await user.supabase.rpc('save_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth,
    p_user_agent: request.headers.get('user-agent')?.slice(0, 300) ?? undefined,
  })
  if (error) {
    const code = error.message.includes('rate_limited') ? 429 : 400
    return jsonError(code, error.message.includes('rate_limited') ? 'rate_limited' : 'invalid_subscription')
  }
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}

/** Stops pushes to this device (turning notifications off, or signing out). */
export async function DELETE(request: Request) {
  const user = await getApiUser()
  if (!user) return jsonError(401, 'not_authenticated')
  const body = await readJsonBody(request, MAX_BODY_BYTES)
  if (body === BODY_TOO_LARGE) return jsonError(413, 'payload_too_large')
  const parsed = removeSchema.safeParse(body)
  if (!parsed.success) return jsonError(400, 'invalid_subscription')
  const { error } = await user.supabase.rpc('delete_push_subscription', { p_endpoint: parsed.data.endpoint })
  if (error) return jsonError(500, 'server_error')
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
