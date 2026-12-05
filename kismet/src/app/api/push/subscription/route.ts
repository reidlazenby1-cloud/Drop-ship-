import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getApiUser, jsonError } from '@/lib/server/api'
import { isAllowedPushEndpoint } from '@/lib/push'
import { isProduction } from '@/lib/env'

const subscriptionSchema = z.object({
  endpoint: z.string().max(1024),
  keys: z.object({ p256dh: z.string().min(16).max(128), auth: z.string().min(8).max(64) }),
})
const removeSchema = z.object({ endpoint: z.string().max(1024) })

async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

/**
 * Saves this device's push subscription for the signed-in member. Called by the app when the member
 * turns notifications on, on each visit (so a shared device follows whoever signed in last), and by the
 * service worker when the browser rotates the subscription.
 */
export async function POST(request: Request) {
  const user = await getApiUser()
  if (!user) return jsonError(401, 'not_authenticated')
  const parsed = subscriptionSchema.safeParse(await readJson(request))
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
  const parsed = removeSchema.safeParse(await readJson(request))
  if (!parsed.success) return jsonError(400, 'invalid_subscription')
  const { error } = await user.supabase.rpc('delete_push_subscription', { p_endpoint: parsed.data.endpoint })
  if (error) return jsonError(500, 'server_error')
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
