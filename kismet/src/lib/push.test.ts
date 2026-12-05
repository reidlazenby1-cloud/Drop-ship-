import { describe, expect, it } from 'vitest'
import { buildPushPayload, deliveryOptions, isAllowedPushEndpoint, skipReason, type ClaimedPush } from './push'

const base: ClaimedPush = {
  id: 'n1',
  type: 'message',
  count: 1,
  match_id: 'm1',
  read: false,
  stale: false,
  preview: 'Hey! Coffee this week?',
  recipient_id: 'u1',
  recipient_status: 'active',
  wants_push: true,
  actor_id: 'u2',
  actor_name: 'Maya',
  actor_thumb_path: 'u2/thumb.webp',
  blocked: false,
  badge: 3,
  subscriptions: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: 'x', auth: 'y' }],
}
const opts = { premiumName: 'Kismet Plus', photoUrl: (p: string | null) => (p ? `https://cdn.test/${p}` : null) }

describe('isAllowedPushEndpoint', () => {
  it('accepts the major push services', () => {
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123')).toBe(true)
    expect(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/gAAA')).toBe(true)
    expect(isAllowedPushEndpoint('https://web.push.apple.com/QGuZ1')).toBe(true)
    expect(isAllowedPushEndpoint('https://wns2-bl2p.notify.windows.com/w/?token=abc')).toBe(true)
  })

  it('rejects anything else', () => {
    expect(isAllowedPushEndpoint('https://evil.example.com/fcm/send/abc')).toBe(false)
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com.evil.com/x')).toBe(false)
    expect(isAllowedPushEndpoint('https://user:pw@fcm.googleapis.com/x')).toBe(false)
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com:8443/x')).toBe(false)
    expect(isAllowedPushEndpoint('http://fcm.googleapis.com/x')).toBe(false)
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/')).toBe(false)
    expect(isAllowedPushEndpoint('http://127.0.0.1:9999/push')).toBe(false)
    expect(isAllowedPushEndpoint('not a url')).toBe(false)
    expect(isAllowedPushEndpoint(42)).toBe(false)
    expect(isAllowedPushEndpoint(`https://fcm.googleapis.com/${'a'.repeat(1100)}`)).toBe(false)
  })

  it('admits localhost only when asked', () => {
    expect(isAllowedPushEndpoint('http://127.0.0.1:9999/push', { allowLocal: true })).toBe(true)
    expect(isAllowedPushEndpoint('https://localhost:9443/push', { allowLocal: true })).toBe(true)
    expect(isAllowedPushEndpoint('http://10.0.0.5/push', { allowLocal: true })).toBe(false)
  })
})

describe('skipReason', () => {
  it('sends a fresh, wanted notification', () => {
    expect(skipReason(base)).toBeNull()
  })
  it('skips read, stale, opted-out, blocked, inactive and device-less items', () => {
    expect(skipReason({ ...base, read: true })).toBe('read')
    expect(skipReason({ ...base, stale: true })).toBe('stale')
    expect(skipReason({ ...base, wants_push: false })).toBe('opted_out')
    expect(skipReason({ ...base, blocked: true })).toBe('blocked')
    expect(skipReason({ ...base, recipient_status: 'banned' })).toBe('inactive')
    expect(skipReason({ ...base, subscriptions: [] })).toBe('no_devices')
    expect(skipReason({ ...base, type: 'premium' })).toBe('unsupported')
    expect(skipReason({ ...base, match_id: null })).toBe('no_match')
  })
  it('still pushes to paused members (existing matches can write to them)', () => {
    expect(skipReason({ ...base, recipient_status: 'paused' })).toBeNull()
  })
})

describe('buildPushPayload', () => {
  it('shows the sender and message for chats, one notification per chat', () => {
    const p = buildPushPayload(base, opts)!
    expect(p).toMatchObject({ title: 'Maya', body: 'Hey! Coffee this week?', url: '/matches/m1', tag: 'chat-m1' })
    expect(p.icon).toBe('https://cdn.test/u2/thumb.webp')
    expect(p.badge).toBe(3)
    expect(buildPushPayload({ ...base, count: 4 }, opts)!.title).toBe('Maya (4 new)')
  })

  it('clips long previews and falls back when there is none', () => {
    expect(buildPushPayload({ ...base, preview: 'x'.repeat(300) }, opts)!.body).toHaveLength(140)
    expect(buildPushPayload({ ...base, preview: null }, opts)!.body).toBe('Sent you a message')
  })

  it('never reveals who liked you', () => {
    const p = buildPushPayload({ ...base, type: 'like', count: 2, actor_name: null, actor_thumb_path: null }, opts)!
    expect(p.title).toBe('2 people liked you')
    expect(p.icon).toBeNull()
    expect(p.url).toBe('/likes')
    expect(JSON.stringify(p)).not.toContain('Maya')
  })

  it('names the sender of a star and links to their profile', () => {
    const p = buildPushPayload({ ...base, type: 'superlike', match_id: null }, opts)!
    expect(p.title).toBe('Maya starred you')
    expect(p.url).toBe('/u/u2')
  })

  it('links matches to the new chat', () => {
    const p = buildPushPayload({ ...base, type: 'match' }, opts)!
    expect(p.title).toBe("It's a match with Maya.")
    expect(p.url).toBe('/matches/m1')
  })

  it('caps the badge', () => {
    expect(buildPushPayload({ ...base, badge: 500 }, opts)!.badge).toBe(99)
  })

  it('returns null for types it does not push', () => {
    expect(buildPushPayload({ ...base, type: 'premium' }, opts)).toBeNull()
  })
})

describe('deliveryOptions', () => {
  it('marks chats and matches urgent', () => {
    expect(deliveryOptions('message').urgency).toBe('high')
    expect(deliveryOptions('match').urgency).toBe('high')
    expect(deliveryOptions('like').urgency).toBe('normal')
  })
})
