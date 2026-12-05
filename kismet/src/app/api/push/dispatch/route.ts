import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isCronRequest } from '@/lib/server/cron'
import { deliverPush, vapidDetails } from '@/lib/server/push'
import { buildPushPayload, skipReason, type ClaimedPush } from '@/lib/push'
import { publicPhotoUrl } from '@/lib/photos'
import { brand } from '@/config/brand'

export const maxDuration = 30

/**
 * Push worker. The database calls this through pg_net the moment a pushable notification is created
 * (and a one-minute sweeper retries leftovers). Rows are claimed with SKIP LOCKED, so overlapping
 * calls never double-send.
 */
export async function POST(request: Request) {
  if (!isCronRequest(request)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const admin = createAdminClient()
  const summary = { claimed: 0, sent: 0, skipped: 0, failed: 0, devices: 0 }
  const configured = vapidDetails() !== null

  // A burst (a popular member getting many likes) can exceed one batch; keep going for a few rounds.
  for (let round = 0; round < 5; round++) {
    const { data, error } = await admin.rpc('claim_push_notifications', { p_limit: 100 })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const items = (data as unknown as ClaimedPush[]) ?? []
    if (items.length === 0) break
    summary.claimed += items.length

    await Promise.all(
      items.map(async (item) => {
        const payload =
          configured && !skipReason(item)
            ? buildPushPayload(item, { premiumName: brand.premiumName, photoUrl: publicPhotoUrl })
            : null
        if (!payload) {
          await admin.rpc('finish_push_notification', { p_id: item.id, p_status: 'skipped' })
          summary.skipped++
          return
        }
        const results = await Promise.all(
          item.subscriptions.map(async (sub) => {
            const result = await deliverPush(sub, payload)
            await admin.rpc('record_push_delivery', {
              p_endpoint: sub.endpoint,
              p_ok: result.ok,
              p_gone: !result.ok && result.gone,
            })
            if (!result.ok && !result.gone) console.error('[push] delivery failed', result.status, result.error)
            return result.ok
          }),
        )
        summary.devices += results.length
        const sent = results.some(Boolean)
        await admin.rpc('finish_push_notification', { p_id: item.id, p_status: sent ? 'sent' : 'failed' })
        if (sent) summary.sent++
        else summary.failed++
      }),
    )
    if (items.length < 100) break
  }

  return NextResponse.json(summary, { headers: { 'Cache-Control': 'no-store' } })
}
