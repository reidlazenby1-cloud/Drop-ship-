import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { matchEmail, messageEmail, sendEmail } from '@/lib/server/email'
import { unsubscribeToken } from '@/lib/server/tokens'
import { isCronRequest } from '@/lib/server/cron'
import { publicPhotoUrl } from '@/lib/photos'
import { SITE_URL } from '@/config/brand'
import { processSafetyEmails } from '@/lib/safety/emails'

export const maxDuration = 60

type Claimed = {
  id: string
  type: 'match' | 'message'
  count: number
  match_id: string | null
  read: boolean
  email: string | null
  recipient_id: string
  recipient_status: string
  recipient_last_active_at: string
  wants_email: boolean
  actor_name: string | null
  actor_thumb_path: string | null
  recently_emailed: boolean
}

/**
 * Email worker, invoked every minute by pg_cron (or Vercel Cron). Claims due notifications with
 * SKIP LOCKED so concurrent runs never double-send, then decides send vs skip per notification.
 */
async function run(request: NextRequest) {
  if (!isCronRequest(request)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const admin = createAdminClient()
  // Fraud notices and statements of reasons go first: they have their own templates and must not be
  // left to the generic claimer below.
  const safety = await processSafetyEmails(admin).catch((err: unknown) => {
    console.error('[safety-email] run failed', err)
    return null
  })
  const { data, error } = await admin.rpc('claim_email_notifications', { p_limit: 50 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const items = (data as unknown as Claimed[]) ?? []
  const summary = { claimed: items.length, sent: 0, skipped: 0, failed: 0, safety }

  for (const item of items) {
    const recentlyActive = Date.now() - new Date(item.recipient_last_active_at).getTime() < 3 * 60 * 1000
    const skip =
      item.read ||
      !item.wants_email ||
      !item.email ||
      !item.match_id ||
      !['active', 'paused'].includes(item.recipient_status) ||
      item.recently_emailed ||
      (item.type === 'message' && recentlyActive)
    if (skip) {
      await admin.rpc('finish_email_notification', { p_id: item.id, p_status: 'skipped' })
      summary.skipped++
      continue
    }
    const unsubscribeUrl = `${SITE_URL}/api/email/unsubscribe?token=${unsubscribeToken(item.recipient_id, item.type)}`
    const input = {
      name: item.actor_name ?? 'Your match',
      matchId: item.match_id!,
      imageUrl: publicPhotoUrl(item.actor_thumb_path),
      unsubscribeUrl,
    }
    const content = item.type === 'match' ? matchEmail(input) : messageEmail({ ...input, count: item.count })
    const result = await sendEmail({ to: item.email!, ...content, unsubscribeUrl })
    await admin.rpc('finish_email_notification', { p_id: item.id, p_status: result.ok ? 'sent' : 'failed' })
    if (result.ok) summary.sent++
    else {
      summary.failed++
      console.error('[email] send failed', item.id, result.error)
    }
  }
  return NextResponse.json(summary, { headers: { 'Cache-Control': 'no-store' } })
}

export const GET = run
export const POST = run
