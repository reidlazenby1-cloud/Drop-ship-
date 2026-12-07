import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isCronRequest } from '@/lib/server/cron'
import { sendEmail } from '@/lib/server/email'
import { deliverPush, vapidDetails } from '@/lib/server/push'
import { unsubscribeToken } from '@/lib/server/tokens'
import {
  lifecycleDeliveryOptions,
  lifecycleEmail,
  lifecyclePush,
  UNSUBSCRIBE_KIND,
  type ClaimedLifecycle,
} from '@/lib/server/lifecycle'
import { publicPhotoUrl } from '@/lib/photos'
import { SITE_URL } from '@/config/brand'

export const maxDuration = 60

/** Sends claimed per round: small enough that a round of emails finishes well inside maxDuration. */
const BATCH = 40
/** Another round starts only this early in the run, so nothing claimed is left half-sent. */
const ROUND_BUDGET_MS = 20_000
/** Resend allows 2 requests a second by default. */
const EMAIL_INTERVAL_MS = 550
const RATE_LIMIT_PAUSE_MS = 1_500
const RATE_LIMITED = /rate limit|too many requests/i

type Outcome = 'sent' | 'skipped' | 'failed'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Lifecycle worker, invoked every 5 minutes by pg_cron. The database decides who is due, on which channel,
 * and logs each send before it goes out (claim_lifecycle_sends; holdout members are logged, never
 * returned). This route renders, delivers and reports each result. See docs/LIFECYCLE.md.
 */
async function run(request: NextRequest) {
  if (!isCronRequest(request)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const admin = createAdminClient()
  const started = Date.now()
  const pushReady = vapidDetails() !== null
  const summary = { claimed: 0, sent: 0, skipped: 0, failed: 0 }
  let nextEmailAt = 0

  const finish = async (item: ClaimedLifecycle, outcome: Outcome, error?: string) => {
    await admin.rpc('finish_lifecycle_send', { p_id: item.id, p_status: outcome, p_error: error })
    summary[outcome]++
  }

  const viaPush = async (item: ClaimedLifecycle) => {
    const payload = pushReady ? lifecyclePush(item, { photoUrl: publicPhotoUrl }) : null
    const targets = item.subscriptions ?? []
    if (!payload) return finish(item, 'skipped', pushReady ? 'no_push_content' : 'push_not_configured')
    if (targets.length === 0) return finish(item, 'skipped', 'no_devices')
    const results = await Promise.all(
      targets.map(async (target) => {
        const result = await deliverPush(target, payload, lifecycleDeliveryOptions(item.kind))
        await admin.rpc('record_push_delivery', {
          p_endpoint: target.endpoint,
          p_ok: result.ok,
          p_gone: !result.ok && result.gone,
        })
        if (!result.ok && !result.gone) console.error('[lifecycle] push failed', item.kind, result.status, result.error)
        return result.ok
      }),
    )
    return results.some(Boolean) ? finish(item, 'sent') : finish(item, 'failed', 'no_device_accepted')
  }

  const viaEmail = async (item: ClaimedLifecycle) => {
    if (item.kind === 'picks' || !item.email) return finish(item, 'skipped', 'no_email')
    const unsubscribeUrl = `${SITE_URL}/api/email/unsubscribe?token=${unsubscribeToken(item.user_id, UNSUBSCRIBE_KIND[item.kind])}`
    const content = lifecycleEmail(item, { unsubscribeUrl, photoUrl: publicPhotoUrl })
    if (!content) return finish(item, 'skipped', 'no_email_content')
    const send = async (): Promise<Awaited<ReturnType<typeof sendEmail>>> => {
      const wait = nextEmailAt - Date.now()
      if (wait > 0) await sleep(wait)
      nextEmailAt = Date.now() + EMAIL_INTERVAL_MS
      try {
        return await sendEmail({ to: item.email!, ...content, unsubscribeUrl })
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    }
    let result = await send()
    // The match and message worker shares the provider's rate limit; a refused request was not sent, so
    // one retry after a pause is safe.
    if (!result.ok && RATE_LIMITED.test(result.error)) {
      nextEmailAt = Date.now() + RATE_LIMIT_PAUSE_MS
      result = await send()
    }
    if (result.ok) return finish(item, 'sent')
    console.error('[lifecycle] email failed', item.kind, item.id, result.error)
    return finish(item, 'failed', result.error)
  }

  do {
    const { data, error } = await admin.rpc('claim_lifecycle_sends', { p_limit: BATCH })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const items = (data as unknown as ClaimedLifecycle[] | null) ?? []
    summary.claimed += items.length
    // Pushes in parallel; emails one after another, paced for the provider's rate limit.
    await Promise.all([
      Promise.all(items.filter((item) => item.channel === 'push').map(viaPush)),
      (async () => {
        for (const item of items.filter((i) => i.channel === 'email')) await viaEmail(item)
      })(),
    ])
    if (items.length < BATCH) break
  } while (Date.now() - started < ROUND_BUDGET_MS)

  return NextResponse.json(summary, { headers: { 'Cache-Control': 'no-store' } })
}

export const GET = run
export const POST = run
