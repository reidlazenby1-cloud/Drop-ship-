import { describe, expect, it } from 'vitest'
import {
  lifecycleDeliveryOptions,
  lifecycleEmail,
  lifecyclePush,
  listNames,
  UNSUBSCRIBE_KIND,
  type ClaimedLifecycle,
} from './lifecycle'

const base = {
  id: 's1',
  user_id: 'u1',
  channel: 'push' as const,
  name: 'Ana',
  email: 'ana@example.test',
  tier: 'free',
  city: 'Austin',
  local_date: '2026-12-07',
  names: null,
  other_name: null,
  other_thumb_path: null,
  badge: 4,
  subscriptions: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/a', p256dh: 'x', auth: 'y' }],
}
const opts = { photoUrl: (p: string | null) => (p ? `https://cdn.test/${p}` : null) }
const unsubscribeUrl = 'https://kismet.test/api/email/unsubscribe?token=abc'

const digest = (over: Partial<ClaimedLifecycle> & { data?: object } = {}) =>
  ({
    ...base,
    kind: 'likes_digest',
    data: { likes: 3, stars: 0, since: '2026-12-06T19:00:00Z' },
    ...over,
  }) as ClaimedLifecycle

const turn = (over: Partial<ClaimedLifecycle> & { data?: object } = {}) =>
  ({
    ...base,
    kind: 'your_turn',
    other_name: 'Theo',
    other_thumb_path: 'theo/t.webp',
    data: { match_id: 'm1', other_id: 'u2', waiting_hours: 26 },
    ...over,
  }) as ClaimedLifecycle

const winback = (data: object, over: Partial<ClaimedLifecycle> = {}) =>
  ({
    ...base,
    channel: 'email',
    kind: 'winback',
    data: { step: 1, days_away: 3, likes: 0, new_nearby: 0, unread_chats: 0, ...data },
    ...over,
  }) as ClaimedLifecycle

describe('listNames', () => {
  it('joins up to three names and counts the rest', () => {
    expect(listNames(['Maya'], 1)).toBe('Maya')
    expect(listNames(['Maya', 'Jo'], 2)).toBe('Maya and Jo')
    expect(listNames(['Maya', 'Jo', 'Sam'], 3)).toBe('Maya, Jo and Sam')
    expect(listNames(['Maya', 'Jo', 'Sam'], 5)).toBe('Maya, Jo, Sam and 2 others')
    expect(listNames(['Maya'], 2)).toBe('Maya and 1 other')
    expect(listNames(['Maya', 'Jo', 'Sam', 'Lee'], 4)).toBe('Maya, Jo, Sam and 1 other')
    expect(listNames([], 4)).toBe('')
  })
})

describe('likes roundup', () => {
  it('gives free members an honest count with no names, linking to Likes', () => {
    const push = lifecyclePush(digest({ names: ['Maya'] }), opts)!
    expect(push).toMatchObject({ type: 'likes_digest', title: '3 new people liked you', url: '/likes', tag: 'likes' })
    expect(push.body).toBe('See who with Kismet Plus, or keep swiping to find them.')
    expect(push.icon).toBeNull()
    expect(push.badge).toBe(4)

    const email = lifecycleEmail(digest({ names: ['Maya'] }), { ...opts, unsubscribeUrl })!
    expect(email.subject).toBe('3 new people liked you')
    expect(email.html).not.toContain('Maya')
    expect(email.text).not.toContain('Maya')
    expect(email.html).toContain('http://localhost:3000/likes')
    expect(email.html).toContain(unsubscribeUrl)
    expect(email.html).toContain('daily likes roundup')
    expect(email.text).toContain(`Turn off the daily likes roundup: ${unsubscribeUrl}`)
  })

  it('says "someone" for a single like', () => {
    expect(lifecyclePush(digest({ data: { likes: 1, stars: 0, since: '' } }), opts)!.title).toBe(
      'Someone new liked you',
    )
  })

  it('mentions stars to free members, which always show who sent them', () => {
    const mixed = lifecyclePush(digest({ data: { likes: 3, stars: 1, since: '' } }), opts)!
    expect(mixed.body).toBe('Including 1 star you can see now. See everyone with Kismet Plus.')
    const onlyStar = lifecyclePush(digest({ data: { likes: 1, stars: 1, since: '' } }), opts)!
    expect(onlyStar.title).toBe('Someone starred you')
    const email = lifecycleEmail(digest({ data: { likes: 2, stars: 2, since: '' } }), { ...opts, unsubscribeUrl })!
    expect(email.subject).toBe('2 people starred you')
    expect(email.text).toContain('see who they are')
  })

  it('names up to three people for Plus and Select', () => {
    const plus = lifecyclePush(
      digest({ tier: 'plus', names: ['Maya', 'Jo'], data: { likes: 5, stars: 0, since: '' } }),
      opts,
    )!
    expect(plus.title).toBe('Maya, Jo and 3 others liked you')
    expect(plus.body).toBe('Like them back and it’s a match.')
    const select = lifecycleEmail(digest({ tier: 'select', names: ['Maya', 'Jo', 'Sam'] }), {
      ...opts,
      unsubscribeUrl,
    })!
    expect(select.subject).toBe('Maya, Jo and Sam liked you')
    expect(select.html).not.toContain('Kismet Plus')
  })

  it('falls back to a count when a paid member’s likers have no names to show', () => {
    expect(lifecyclePush(digest({ tier: 'plus', names: [] }), opts)!.title).toBe('3 new people liked you')
  })

  it('escapes names in HTML', () => {
    const email = lifecycleEmail(digest({ tier: 'plus', names: ['<b>Jo</b>'] }), { ...opts, unsubscribeUrl })!
    expect(email.html).not.toContain('<b>Jo</b>')
    expect(email.html).toContain('&lt;b&gt;Jo&lt;/b&gt;')
  })
})

describe('your turn', () => {
  it('nudges toward the chat with the match’s photo, collapsing with that chat’s pushes', () => {
    const push = lifecyclePush(turn(), opts)!
    expect(push).toMatchObject({
      type: 'your_turn',
      title: 'Your turn with Theo',
      body: 'Theo is waiting on your reply. Pick up where you left off.',
      url: '/matches/m1',
      tag: 'chat-m1',
      icon: 'https://cdn.test/theo/t.webp',
    })
  })

  it('never includes message text in the email and links to the chat', () => {
    const email = lifecycleEmail(turn({ channel: 'email' }), { ...opts, unsubscribeUrl })!
    expect(email.subject).toBe('Your turn: Theo is waiting on your reply')
    expect(email.text).toContain('It’s been a day since Theo’s last message')
    expect(email.text).toContain('we never include message text')
    expect(email.html).toContain('http://localhost:3000/matches/m1')
    expect(email.html).toContain('Reply to Theo')
    expect(email.html).toContain('https://cdn.test/theo/t.webp')
    expect(email.html).toContain('your-turn reminders')
  })

  it('says two days once it has been that long, and copes with a missing name', () => {
    const email = lifecycleEmail(
      turn({ other_name: null, data: { match_id: 'm1', other_id: 'u2', waiting_hours: 50 } }),
      {
        ...opts,
        unsubscribeUrl,
      },
    )!
    expect(email.subject).toBe('Your turn: Your match is waiting on your reply')
    expect(email.text).toContain('two days')
  })
})

describe('picks', () => {
  it('is a push to Today with no email version', () => {
    const item = { ...base, kind: 'picks', data: {} } as ClaimedLifecycle
    expect(lifecyclePush(item, opts)).toMatchObject({
      type: 'picks',
      title: 'Today’s picks are ready',
      url: '/today',
      tag: 'picks',
    })
    expect(lifecyclePush(item, opts)!.body).toContain('Same Page')
    expect(lifecycleEmail(item, { ...opts, unsubscribeUrl })).toBeNull()
  })
})

describe('catch-up emails', () => {
  it('leads with what matters most and lists every real fact', () => {
    const email = lifecycleEmail(winback({ unread_chats: 2, likes: 3, new_nearby: 12 }), { ...opts, unsubscribeUrl })!
    expect(email.subject).toBe('2 matches are waiting on your reply')
    expect(email.text).toContain(
      'Since your last visit, 2 matches are waiting on your reply, 3 people liked you and 12 new people joined near Austin.',
    )
    expect(email.html).toContain('http://localhost:3000/matches')
    expect(email.html).toContain('Open your chats')
    expect(email.text).toContain(`Turn off catch-up emails: ${unsubscribeUrl}`)
  })

  it('points at Likes, then at Discover, when there are no chats waiting', () => {
    const likes = lifecycleEmail(winback({ likes: 1, new_nearby: 4 }), { ...opts, unsubscribeUrl })!
    expect(likes.subject).toBe('Someone liked you while you were away')
    expect(likes.html).toContain('http://localhost:3000/likes')
    const nearby = lifecycleEmail(winback({ new_nearby: 100 }, { city: null }), { ...opts, unsubscribeUrl })!
    expect(nearby.subject).toBe('100+ new people near you')
    expect(nearby.html).toContain('http://localhost:3000/discover')
  })

  it('says goodbye honestly on the third and last email', () => {
    const first = lifecycleEmail(winback({ step: 1, likes: 1 }), { ...opts, unsubscribeUrl })!
    expect(first.text).toContain('Your profile is still live')
    const second = lifecycleEmail(winback({ step: 2, likes: 1 }), { ...opts, unsubscribeUrl })!
    expect(second.text).toContain('It’s been a week')
    const last = lifecycleEmail(winback({ step: 3, new_nearby: 5 }), { ...opts, unsubscribeUrl })!
    expect(last.text).toContain('This is our last email for a while')
    expect(last.text).toContain('Pause your profile')
  })

  it('is never a push', () => {
    expect(lifecyclePush(winback({ likes: 1 }), opts)).toBeNull()
  })
})

describe('delivery', () => {
  it('is never urgent and expires before the next send would come', () => {
    expect(lifecycleDeliveryOptions('picks')).toEqual({ TTL: 3 * 3600, urgency: 'normal' })
    expect(lifecycleDeliveryOptions('likes_digest')).toEqual({ TTL: 4 * 3600, urgency: 'normal' })
    expect(lifecycleDeliveryOptions('your_turn')).toEqual({ TTL: 6 * 3600, urgency: 'normal' })
  })

  it('maps every email to the settings switch its unsubscribe link turns off', () => {
    expect(UNSUBSCRIBE_KIND).toEqual({ likes_digest: 'likes_digest', your_turn: 'reminders', winback: 'winback' })
  })
})
