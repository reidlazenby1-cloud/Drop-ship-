import 'server-only'
import { sendNotification, WebPushError } from 'web-push'
import { isProduction, optionalServerEnv, publicEnv } from '@/lib/env'
import { brand } from '@/config/brand'
import { deliveryOptions, isAllowedPushEndpoint, type PushPayload, type PushType } from '@/lib/push'
import type { LifecyclePushPayload } from '@/lib/server/lifecycle'

export type PushTarget = { endpoint: string; p256dh: string; auth: string }
export type DeliveryResult = { ok: true } | { ok: false; gone: boolean; status?: number; error: string }

/** VAPID keys, or null when web push isn't set up (the app then hides every push control). */
export function vapidDetails() {
  const publicKey = publicEnv.vapidPublicKey
  const privateKey = optionalServerEnv('VAPID_PRIVATE_KEY')
  if (!publicKey || !privateKey) return null
  return { subject: optionalServerEnv('VAPID_SUBJECT') ?? `mailto:${brand.supportEmail}`, publicKey, privateKey }
}

export type DeliveryOptions = { TTL: number; urgency: 'high' | 'normal' }

/**
 * Encrypts and sends one notification to one device. Never throws. Lifecycle pushes pass their own
 * delivery options; event pushes default to the ones for their type.
 */
export async function deliverPush(
  target: PushTarget,
  payload: PushPayload | LifecyclePushPayload,
  options?: DeliveryOptions,
): Promise<DeliveryResult> {
  const vapid = vapidDetails()
  if (!vapid) return { ok: false, gone: false, error: 'push_not_configured' }
  // Re-checked here as well as in the database: the endpoint decides where our server sends a request.
  if (!isAllowedPushEndpoint(target.endpoint, { allowLocal: !isProduction })) {
    return { ok: false, gone: true, error: 'endpoint_not_allowed' }
  }
  try {
    await sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      { vapidDetails: vapid, timeout: 10_000, ...(options ?? deliveryOptions(payload.type as PushType)) },
    )
    return { ok: true }
  } catch (error) {
    if (error instanceof WebPushError) {
      // 404/410: the subscription no longer exists. 403/400: keys don't match this subscription anymore.
      const gone = [400, 403, 404, 410].includes(error.statusCode)
      return { ok: false, gone, status: error.statusCode, error: error.body || error.message }
    }
    return { ok: false, gone: false, error: error instanceof Error ? error.message : String(error) }
  }
}
