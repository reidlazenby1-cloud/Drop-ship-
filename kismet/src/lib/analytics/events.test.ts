import { describe, expect, it } from 'vitest'
import { CLIENT_EVENT_NAMES, EVENT_LIMITS, isClientEventName, isSameOriginRequest, parseClientEvents } from './events'

const SITE = 'https://kismet.example'

describe('client event allowlist', () => {
  it('lists exactly the events the client is allowed to send', () => {
    expect([...CLIENT_EVENT_NAMES].sort()).toEqual(
      [
        'checkout_start',
        'install_prompt',
        'pack_click',
        'paywall_cta',
        'paywall_view',
        'plan_selected',
        'push_prompt',
      ].sort(),
    )
  })

  it('recognises allowlisted names only, including against prototype keys', () => {
    expect(isClientEventName('paywall_view')).toBe(true)
    expect(isClientEventName('match')).toBe(false)
    expect(isClientEventName('subscription_started')).toBe(false)
    expect(isClientEventName('toString')).toBe(false)
    expect(isClientEventName('__proto__')).toBe(false)
    expect(isClientEventName(42)).toBe(false)
  })
})

describe('parseClientEvents', () => {
  it('accepts every allowlisted event with valid props', () => {
    const events = [
      { name: 'paywall_view', props: { reason: 'likes', tier: 'free' } },
      { name: 'paywall_view', props: { reason: 'premium', tier: 'plus' } },
      { name: 'paywall_cta', props: { reason: 'select', upsell: 'select' } },
      { name: 'plan_selected', props: { plan: 'premium_semiannual' } },
      { name: 'checkout_start', props: { plan: 'select_monthly' } },
      { name: 'checkout_start', props: { pack: 'stars_12' } },
      { name: 'pack_click', props: { pack: 'boosts_3', reason: 'boost' } },
      { name: 'install_prompt', props: { platform: 'ios', outcome: 'shown' } },
      { name: 'push_prompt', props: { outcome: 'granted' } },
    ]
    const result = parseClientEvents({ events })
    expect(result).toEqual({ ok: true, events })
  })

  it('rejects a malformed envelope', () => {
    expect(parseClientEvents(null)).toEqual({ ok: false, error: 'invalid_body' })
    expect(parseClientEvents([])).toEqual({ ok: false, error: 'invalid_body' })
    expect(parseClientEvents({})).toEqual({ ok: false, error: 'invalid_body' })
    expect(parseClientEvents({ events: [] })).toEqual({ ok: false, error: 'invalid_body' })
    expect(parseClientEvents({ events: 'paywall_view' })).toEqual({ ok: false, error: 'invalid_body' })
    expect(parseClientEvents({ events: [{ name: 'push_prompt', props: { outcome: 'shown' } }], user_id: 'x' })).toEqual(
      { ok: false, error: 'invalid_body' },
    )
    // Extra keys on an event (a client trying to pick its own user or timestamp) are refused.
    expect(
      parseClientEvents({
        events: [{ name: 'push_prompt', props: { outcome: 'shown' }, created_at: '2020-01-01T00:00:00Z' }],
      }),
    ).toEqual({ ok: false, error: 'invalid_body' })
  })

  it(`caps a batch at ${EVENT_LIMITS.batch} events`, () => {
    const one = { name: 'push_prompt', props: { outcome: 'shown' } }
    expect(parseClientEvents({ events: Array(EVENT_LIMITS.batch).fill(one) }).ok).toBe(true)
    expect(parseClientEvents({ events: Array(EVENT_LIMITS.batch + 1).fill(one) })).toEqual({
      ok: false,
      error: 'invalid_body',
    })
  })

  it('rejects server-only and unknown event names, pointing at the offending index', () => {
    const ok = { name: 'push_prompt', props: { outcome: 'shown' } }
    expect(parseClientEvents({ events: [ok, { name: 'match', props: {} }] })).toEqual({
      ok: false,
      error: 'unknown_event:1',
    })
    expect(parseClientEvents({ events: [{ name: 'subscription_started', props: { tier: 'select' } }] })).toEqual({
      ok: false,
      error: 'unknown_event:0',
    })
    expect(parseClientEvents({ events: [{ name: 'x'.repeat(49), props: {} }] })).toEqual({
      ok: false,
      error: 'invalid_body',
    })
  })

  it('validates props strictly: no missing, unknown or out-of-range values', () => {
    const bad = [
      { name: 'paywall_view', props: { reason: 'likes' } },
      { name: 'paywall_view', props: { reason: 'likes', tier: 'gold' } },
      { name: 'paywall_view', props: { reason: 'nowhere', tier: 'free' } },
      { name: 'paywall_view', props: { reason: 'likes', tier: 'free', email: 'a@b.co' } },
      { name: 'paywall_view' },
      { name: 'plan_selected', props: { plan: 'premium_lifetime' } },
      { name: 'checkout_start', props: { plan: 'premium_monthly', pack: 'stars_3' } },
      { name: 'checkout_start', props: {} },
      { name: 'pack_click', props: { pack: 'stars_1000', reason: 'likes' } },
      { name: 'install_prompt', props: { platform: 'windows-phone', outcome: 'shown' } },
      { name: 'push_prompt', props: { outcome: 'shown', note: 'x'.repeat(5000) } },
      { name: 'push_prompt', props: ['shown'] },
    ]
    for (const event of bad) {
      expect(parseClientEvents({ events: [event] }), JSON.stringify(event)).toEqual({
        ok: false,
        error: 'invalid_props:0',
      })
    }
  })

  it('is all or nothing: one bad event rejects the batch', () => {
    const ok = { name: 'push_prompt', props: { outcome: 'shown' } }
    const result = parseClientEvents({ events: [ok, ok, { name: 'push_prompt', props: { outcome: 'maybe' } }] })
    expect(result).toEqual({ ok: false, error: 'invalid_props:2' })
  })
})

describe('isSameOriginRequest', () => {
  const url = `${SITE}/api/events`
  const headers = (init: Record<string, string>) => new Headers(init)

  it('accepts same-origin requests and requests without browser metadata', () => {
    expect(isSameOriginRequest(headers({ origin: SITE, 'sec-fetch-site': 'same-origin' }), url, SITE)).toBe(true)
    expect(isSameOriginRequest(headers({ origin: SITE }), url, SITE)).toBe(true)
    expect(isSameOriginRequest(headers({}), url, SITE)).toBe(true)
  })

  it('accepts the configured site origin behind a proxy that rewrites the request host', () => {
    expect(isSameOriginRequest(headers({ origin: SITE }), 'http://127.0.0.1:3000/api/events', SITE)).toBe(true)
  })

  it('refuses cross-site and same-site (other subdomain) requests', () => {
    expect(isSameOriginRequest(headers({ 'sec-fetch-site': 'cross-site' }), url, SITE)).toBe(false)
    expect(isSameOriginRequest(headers({ 'sec-fetch-site': 'same-site' }), url, SITE)).toBe(false)
    expect(isSameOriginRequest(headers({ origin: 'https://evil.example' }), url, SITE)).toBe(false)
    expect(isSameOriginRequest(headers({ origin: 'https://kismet.example.evil.example' }), url, SITE)).toBe(false)
    expect(isSameOriginRequest(headers({ origin: 'null' }), url, SITE)).toBe(false)
  })
})
