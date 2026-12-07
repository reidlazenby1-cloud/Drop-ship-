import { expect, test, type APIRequestContext } from '@playwright/test'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import Stripe from 'stripe'
import { admin } from './admin'
import type { Database } from '../src/lib/supabase/database.types'

/**
 * Regression tests for the red-team findings in docs/SECURITY.md that need the running app: parallel
 * requests, upload limits, the verification upload route and Stripe webhook ordering. Every member made
 * here lives in Juneau (no other test uses it) and is deleted afterwards.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
const JUNEAU = 5554072

type Gender = Database['public']['Enums']['gender']
const created: string[] = []

async function member(name: string, gender: Gender, showMe: Gender[]) {
  // Members are made many at once: a random suffix, since millisecond-based ones collide.
  const email = `sec${name.toLowerCase()}+${crypto.randomUUID().slice(0, 13)}@e2e.example.test`
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { birthdate: '1994-06-15' },
  })
  if (error || !data.user) throw error
  const id = data.user.id
  created.push(id)
  const now = new Date().toISOString()
  const { error: profileError } = await admin
    .from('profiles')
    .update({
      display_name: name,
      gender,
      show_me: showMe,
      city_id: JUNEAU,
      interests: ['coffee', 'dogs', 'tacos', 'hiking'],
      looking_for: 'long_term',
      kids: 'open',
      drinking: 'sometimes',
      smoking: 'never',
      status: 'active',
      onboarded_at: now,
      guidelines_accepted_at: now,
      pref_age_min: 18,
      pref_age_max: 60,
      pref_distance_km: 150,
    })
    .eq('id', id)
  if (profileError) throw profileError
  return { id, email }
}

/** Signs a member in without email: a Supabase client for RPCs, and the app's own session cookies. */
async function signIn(email: string) {
  const { data: link, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email })
  if (error) throw error
  const client = createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error: verifyError } = await client.auth.verifyOtp({
    type: 'email',
    token_hash: link.properties.hashed_token,
  })
  if (verifyError || !data.session) throw verifyError ?? new Error('no session')
  const jar = new Map<string, string>()
  const ssr = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => cookies.forEach((c) => jar.set(c.name, c.value)),
    },
  })
  await ssr.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token })
  const cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ')
  return { client, cookie }
}

async function jpeg(width: number, height: number, color: string) {
  return sharp({ create: { width, height, channels: 3, background: color } })
    .jpeg()
    .toBuffer()
}

async function selfieFiles(userId: string) {
  const { data } = await admin.storage.from('verification').list(userId)
  return (data ?? []).map((f) => f.name)
}

test.afterAll(async () => {
  for (const id of created) {
    const files = await selfieFiles(id)
    if (files.length) await admin.storage.from('verification').remove(files.map((f) => `${id}/${f}`))
    await admin.auth.admin.deleteUser(id)
  }
})

test('SEC-01: parallel likes from a free member stop at the daily cap', async () => {
  const { data: config } = await admin.from('app_config').select('free_daily_likes').eq('id', 1).single()
  const cap = config!.free_daily_likes
  const swiper = await member('Rae', 'woman', ['man'])
  const targets = await Promise.all(Array.from({ length: cap + 6 }, () => member('Sam', 'man', ['woman'])))
  const { client } = await signIn(swiper.email)

  // All at once, the way a script would send them.
  const results = await Promise.all(targets.map((t) => client.rpc('swipe', { p_target: t.id, p_action: 'like' })))
  expect(results.filter((r) => r.error)).toEqual([])
  const statuses = results.map((r) => (r.data as { status: string }).status)
  expect(statuses.filter((s) => s === 'ok')).toHaveLength(cap)
  expect(statuses.filter((s) => s === 'limit_reached')).toHaveLength(6)

  const { count } = await admin
    .from('swipes')
    .select('*', { count: 'exact', head: true })
    .eq('swiper_id', swiper.id)
    .eq('action', 'like')
  expect(count).toBe(cap)
})

test('uploads and JSON bodies over their limits are refused before processing', async ({ request }) => {
  const me = await member('Uma', 'woman', ['man'])
  const { cookie } = await signIn(me.email)
  const huge = { name: 'huge.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(13 * 1024 * 1024, 0xff) }

  const anonymous = await request.post('/api/photos', { multipart: { file: huge } })
  expect(anonymous.status()).toBe(401)

  for (const path of ['/api/photos', '/api/verification']) {
    const res = await request.post(path, { headers: { cookie }, multipart: { id: crypto.randomUUID(), file: huge } })
    expect(res.status(), path).toBe(413)
    expect((await res.json()).error).toBe('file_too_large')
  }

  const notAForm = await request.post('/api/photos', { headers: { cookie }, data: { file: 'x' } })
  expect(notAForm.status()).toBe(400)

  const bloated = await request.post('/api/push/subscription', {
    headers: { cookie },
    data: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'x'.repeat(20_000), auth: 'y' } },
  })
  expect(bloated.status()).toBe(413)
})

async function postSelfie(request: APIRequestContext, cookie: string, id: string, color: string) {
  return request.post('/api/verification', {
    headers: { cookie },
    multipart: { id, file: { name: 'selfie.jpg', mimeType: 'image/jpeg', buffer: await jpeg(720, 960, color) } },
  })
}

test('a selfie under review cannot be replaced or deleted, and poses are per member', async ({ request }) => {
  const me = await member('Val', 'woman', ['man'])
  const other = await member('Wes', 'man', ['woman'])
  const mine = await signIn(me.email)
  const theirs = await signIn(other.email)

  const { data: pose, error } = await mine.client.rpc('start_verification')
  expect(error).toBeNull()
  const poseId = (pose as { id: string }).id
  const { data: otherPose } = await theirs.client.rpc('start_verification')
  const otherPoseId = (otherPose as { id: string }).id

  // Someone else's pose: refused before anything is stored.
  const stolen = await postSelfie(request, mine.cookie, otherPoseId, '#336699')
  expect(stolen.status()).toBe(404)
  expect(await selfieFiles(me.id)).toEqual([])

  const first = await postSelfie(request, mine.cookie, poseId, '#996633')
  expect(first.status()).toBe(201)
  const files = await selfieFiles(me.id)
  expect(files).toHaveLength(1)
  const { data: row } = await admin.from('verifications').select('status, selfie_path').eq('id', poseId).single()
  expect(row).toEqual({ status: 'pending', selfie_path: `${me.id}/${files[0]}` })
  const before = await admin.storage.from('verification').download(row!.selfie_path!)
  const beforeBytes = Buffer.from(await before.data!.arrayBuffer())

  // Sending again for the same pose used to overwrite the selfie under review, then delete it.
  const again = await postSelfie(request, mine.cookie, poseId, '#000000')
  expect(again.status()).toBe(409)
  expect((await again.json()).error).toBe('verification_not_open')
  expect(await selfieFiles(me.id)).toEqual(files)
  const after = await admin.storage.from('verification').download(row!.selfie_path!)
  expect(Buffer.from(await after.data!.arrayBuffer()).equals(beforeBytes)).toBe(true)
})

function subscriptionEvent(opts: {
  userId: string
  subscription: string
  type: 'customer.subscription.created' | 'customer.subscription.updated' | 'customer.subscription.deleted'
  status: 'active' | 'canceled'
  created: number
}) {
  return JSON.stringify({
    id: `evt_sec_${crypto.randomUUID()}`,
    object: 'event',
    api_version: '2026-11-18.endive',
    created: opts.created,
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: opts.type,
    data: {
      object: {
        id: opts.subscription,
        object: 'subscription',
        customer: `cus_sec_${opts.userId.slice(0, 8)}`,
        status: opts.status,
        cancel_at_period_end: false,
        canceled_at: opts.status === 'canceled' ? opts.created : null,
        metadata: { user_id: opts.userId },
        items: {
          object: 'list',
          data: [
            {
              id: 'si_sec',
              object: 'subscription_item',
              current_period_start: opts.created,
              current_period_end: opts.created + 30 * 86400,
              price: {
                id: 'price_sec_monthly',
                object: 'price',
                lookup_key: 'premium_monthly',
                unit_amount: 1999,
                currency: 'usd',
                recurring: { interval: 'month', interval_count: 1 },
              },
            },
          ],
        },
      },
    },
  })
}

test('SEC-05: a late or replayed Stripe event cannot revive a canceled subscription', async ({ request }) => {
  test.skip(!webhookSecret, 'Set STRIPE_WEBHOOK_SECRET for the dev server and the test runner to test the webhook.')
  const me = await member('Zoe', 'woman', ['man'])
  const stripe = new Stripe('sk_test_e2e_placeholder')
  const subscription = `sub_sec_${Date.now()}`
  const t0 = Math.floor(Date.now() / 1000) - 120
  const send = async (payload: string) => {
    const res = await request.post('/api/stripe/webhook', {
      headers: {
        'content-type': 'application/json',
        'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret! }),
      },
      data: payload,
    })
    expect(res.status()).toBe(200)
  }
  const premium = async () => (await admin.rpc('is_premium', { p_user: me.id })).data
  const event = (type: Parameters<typeof subscriptionEvent>[0]['type'], status: 'active' | 'canceled', at: number) =>
    subscriptionEvent({ userId: me.id, subscription, type, status, created: at })

  await send(event('customer.subscription.created', 'active', t0))
  expect(await premium()).toBe(true)
  await send(event('customer.subscription.deleted', 'canceled', t0 + 60))
  expect(await premium()).toBe(false)

  // An update from before the cancellation, delivered after it (Stripe doesn't guarantee order).
  await send(event('customer.subscription.updated', 'active', t0 + 30))
  expect(await premium()).toBe(false)
  // Even a fresh-looking "active" for a subscription Stripe already ended changes nothing.
  await send(event('customer.subscription.updated', 'active', t0 + 90))
  expect(await premium()).toBe(false)
  const { data: row } = await admin.from('subscriptions').select('status').eq('user_id', me.id).single()
  expect(row?.status).toBe('canceled')
})
