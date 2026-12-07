import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import type { ClaimedLifecycle } from '@/lib/server/lifecycle'
import { verifyUnsubscribeToken } from '@/lib/server/tokens'

type Call = { fn: string; args: Record<string, unknown> }

const db = vi.hoisted(() => ({
  calls: [] as { fn: string; args: Record<string, unknown> }[],
  batches: [] as unknown[][],
  claimError: null as null | { message: string },
}))
const sendEmail = vi.hoisted(() => vi.fn())
const deliverPush = vi.hoisted(() => vi.fn())
const vapidDetails = vi.hoisted(() => vi.fn())

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    rpc: async (fn: string, args: Record<string, unknown>) => {
      db.calls.push({ fn, args })
      if (fn === 'claim_lifecycle_sends') {
        if (db.claimError) return { data: null, error: db.claimError }
        return { data: db.batches.shift() ?? [], error: null }
      }
      return { data: null, error: null }
    },
  }),
}))
vi.mock('@/lib/server/email', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/server/email')>()),
  sendEmail,
}))
vi.mock('@/lib/server/push', () => ({ deliverPush, vapidDetails }))

const { POST, GET } = await import('./route')

const base = {
  name: 'Ana',
  email: null,
  tier: 'free',
  city: 'Austin',
  local_date: '2026-12-07',
  names: null,
  other_name: null,
  other_thumb_path: null,
  badge: null,
  subscriptions: null,
}
const USER = '6f1c2b52-4b0e-4f7f-9a43-2c1f7d2f9e10'
const device = { endpoint: 'https://fcm.googleapis.com/fcm/send/ana', p256dh: 'x', auth: 'y' }

const pushDigest = {
  ...base,
  id: 'push-1',
  user_id: USER,
  kind: 'likes_digest',
  channel: 'push',
  badge: 2,
  subscriptions: [device],
  data: { likes: 2, stars: 0, since: '2026-12-06T19:00:00Z' },
} as ClaimedLifecycle
const emailTurn = {
  ...base,
  id: 'email-1',
  user_id: USER,
  kind: 'your_turn',
  channel: 'email',
  email: 'ana@example.test',
  other_name: 'Theo',
  data: { match_id: 'm1', other_id: 'u2', waiting_hours: 30 },
} as ClaimedLifecycle
const emailWinback = {
  ...base,
  id: 'email-2',
  user_id: USER,
  kind: 'winback',
  channel: 'email',
  email: 'ana@example.test',
  data: { step: 1, days_away: 3, likes: 2, new_nearby: 0, unread_chats: 0 },
} as ClaimedLifecycle

const request = (secret = 'cron-test-secret') =>
  new NextRequest('http://localhost/api/cron/lifecycle', {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` },
  })

const finishes = () =>
  db.calls
    .filter((c: Call) => c.fn === 'finish_lifecycle_send')
    .map((c: Call) => [c.args.p_id, c.args.p_status, c.args.p_error])

beforeEach(() => {
  vi.stubEnv('CRON_SECRET', 'cron-test-secret')
  vi.stubEnv('APP_SECRET', 'unit-test-secret-0123456789abcdef0123456789')
  db.calls = []
  db.batches = []
  db.claimError = null
  sendEmail.mockReset().mockResolvedValue({ ok: true, id: 'em_1' })
  deliverPush.mockReset().mockResolvedValue({ ok: true })
  vapidDetails.mockReset().mockReturnValue({ subject: 'mailto:x@y.z', publicKey: 'pub', privateKey: 'priv' })
})

describe('POST /api/cron/lifecycle', () => {
  it('refuses calls without the cron secret', async () => {
    const res = await POST(request('wrong'))
    expect(res.status).toBe(401)
    expect(db.calls).toHaveLength(0)
  })

  it('delivers claimed pushes and emails and reports each one back', async () => {
    db.batches = [[pushDigest, emailTurn, emailWinback]]
    const res = await POST(request())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ claimed: 3, sent: 3, skipped: 0, failed: 0 })

    // One claim: the batch was short, so there was nothing more to claim.
    expect(db.calls.filter((c: Call) => c.fn === 'claim_lifecycle_sends')).toHaveLength(1)
    expect(finishes()).toEqual(
      expect.arrayContaining([
        ['push-1', 'sent', undefined],
        ['email-1', 'sent', undefined],
        ['email-2', 'sent', undefined],
      ]),
    )

    // The push went to the member's device, never urgent, and the delivery was recorded.
    expect(deliverPush).toHaveBeenCalledTimes(1)
    const [target, payload, options] = deliverPush.mock.calls[0]!
    expect(target).toEqual(device)
    expect(payload).toMatchObject({ type: 'likes_digest', title: '2 new people liked you', url: '/likes', badge: 2 })
    expect(options).toEqual({ TTL: 4 * 3600, urgency: 'normal' })
    expect(db.calls).toContainEqual({
      fn: 'record_push_delivery',
      args: { p_endpoint: device.endpoint, p_ok: true, p_gone: false },
    })

    // Each email carries a one-click unsubscribe for its own switch.
    expect(sendEmail).toHaveBeenCalledTimes(2)
    const kinds = sendEmail.mock.calls.map(([email]) => {
      const token = new URL(email.unsubscribeUrl).searchParams.get('token')!
      return [email.to, email.subject, verifyUnsubscribeToken(token)?.kind]
    })
    expect(kinds).toEqual([
      ['ana@example.test', 'Your turn: Theo is waiting on your reply', 'reminders'],
      ['ana@example.test', '2 people liked you while you were away', 'winback'],
    ])
  })

  it('skips pushes when web push is not configured and records failed emails', async () => {
    vapidDetails.mockReturnValue(null)
    sendEmail.mockResolvedValueOnce({ ok: false, error: 'The from address is not verified' })
    db.batches = [[pushDigest, emailTurn]]
    const res = await POST(request())
    expect(await res.json()).toEqual({ claimed: 2, sent: 0, skipped: 1, failed: 1 })
    expect(deliverPush).not.toHaveBeenCalled()
    expect(sendEmail).toHaveBeenCalledTimes(1)
    expect(finishes()).toEqual(
      expect.arrayContaining([
        ['push-1', 'skipped', 'push_not_configured'],
        ['email-1', 'failed', 'The from address is not verified'],
      ]),
    )
  })

  it('retries an email once after a pause when the provider is rate limiting', async () => {
    vi.useFakeTimers()
    try {
      const tooMany = { ok: false, error: 'Too many requests. You can only make 2 requests per second.' }
      sendEmail.mockResolvedValueOnce(tooMany).mockResolvedValueOnce({ ok: true, id: 'em_2' })
      sendEmail.mockResolvedValueOnce(tooMany).mockResolvedValueOnce(tooMany)
      db.batches = [[emailTurn, emailWinback]]
      const pending = POST(request())
      await vi.advanceTimersByTimeAsync(10_000)
      expect(await (await pending).json()).toEqual({ claimed: 2, sent: 1, skipped: 0, failed: 1 })
      expect(sendEmail).toHaveBeenCalledTimes(4)
      expect(finishes()).toEqual([
        ['email-1', 'sent', undefined],
        ['email-2', 'failed', tooMany.error],
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('marks a push failed when no device accepts it, and prunes gone devices', async () => {
    deliverPush.mockResolvedValue({ ok: false, gone: true, status: 410, error: 'gone' })
    db.batches = [[pushDigest]]
    const res = await POST(request())
    expect(await res.json()).toEqual({ claimed: 1, sent: 0, skipped: 0, failed: 1 })
    expect(db.calls).toContainEqual({
      fn: 'record_push_delivery',
      args: { p_endpoint: device.endpoint, p_ok: false, p_gone: true },
    })
    expect(finishes()).toEqual([['push-1', 'failed', 'no_device_accepted']])
  })

  it('skips a push with no devices left and an email with no address', async () => {
    db.batches = [
      [{ ...pushDigest, subscriptions: [] } as ClaimedLifecycle, { ...emailTurn, email: null } as ClaimedLifecycle],
    ]
    const res = await POST(request())
    expect(await res.json()).toEqual({ claimed: 2, sent: 0, skipped: 2, failed: 0 })
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it('reports a database error', async () => {
    db.claimError = { message: 'boom' }
    const res = await GET(request())
    expect(res.status).toBe(500)
  })
})
