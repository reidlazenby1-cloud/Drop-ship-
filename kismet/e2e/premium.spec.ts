import { expect, test } from '@playwright/test'
import Stripe from 'stripe'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

/**
 * The paywall always renders (Stripe or not). When the dev server and this runner share a
 * STRIPE_WEBHOOK_SECRET (and the server has any STRIPE_SECRET_KEY), the second half signs real
 * webhook payloads locally and checks that premium unlocks and locks again, without calling Stripe.
 */
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

function subscriptionEvent(userId: string, id: string, status: 'active' | 'canceled') {
  const now = Math.floor(Date.now() / 1000)
  return JSON.stringify({
    id,
    object: 'event',
    api_version: '2026-11-18.endive',
    created: now,
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: status === 'canceled' ? 'customer.subscription.deleted' : 'customer.subscription.created',
    data: {
      object: {
        id: `sub_e2e_${userId.slice(0, 8)}`,
        object: 'subscription',
        customer: `cus_e2e_${userId.slice(0, 8)}`,
        status,
        cancel_at_period_end: false,
        canceled_at: status === 'canceled' ? now : null,
        metadata: { user_id: userId },
        items: {
          object: 'list',
          data: [
            {
              id: 'si_e2e',
              object: 'subscription_item',
              current_period_start: now,
              current_period_end: now + 30 * 86400,
              price: {
                id: 'price_e2e_monthly',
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

test('premium: plans render, a signed webhook unlocks premium, cancellation locks it again', async ({
  page,
  request,
}) => {
  const email = uniqueEmail('premium')
  const me = await createMember({ email, name: 'Casey', gender: 'woman', showMe: ['man'] })

  await signInWithEmail(page, email, '/premium')
  await expect(page.getByRole('heading', { name: /Stop guessing/ })).toBeVisible()
  const tiers = page.getByRole('radiogroup', { name: 'Membership' })
  await expect(tiers.getByRole('radio', { name: 'Plus' })).toHaveAttribute('aria-checked', 'true')
  const plans = page.getByRole('group', { name: 'Pick your plan' }).getByRole('radio')
  // Two plans up front; "Most popular" (6 months) is preselected.
  await expect(plans).toHaveCount(2)
  await expect(page.getByRole('radio', { name: /6 months/ })).toBeChecked()
  await page.getByRole('button', { name: 'All plans' }).click()
  await expect(plans).toHaveCount(4)
  await page.getByText('12 months').click()
  await expect(page.getByRole('radio', { name: /12 months/ })).toBeChecked()
  await expect(page.getByRole('button', { name: /Get Plus · \$119\.88/ })).toBeVisible()

  // Select: its own plans and a gold call to action.
  await tiers.getByRole('radio', { name: 'Select' }).click()
  await expect(page.getByRole('heading', { name: /Be the first/ })).toBeVisible()
  await expect(plans).toHaveCount(2)
  await expect(page.getByRole('button', { name: /Get Select · \$159\.99/ })).toBeVisible()

  // Packs and the comparison table are there for everyone.
  await expect(page.getByRole('table')).toContainText('Your likes seen first')
  await expect(page.getByRole('button', { name: /Buy 12 stars for \$14\.99/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Buy 3 boosts for \$9\.99/ })).toBeVisible()

  test.skip(!webhookSecret, 'Set STRIPE_WEBHOOK_SECRET for the dev server and the test runner to test the webhook.')
  const stripe = new Stripe('sk_test_e2e_placeholder')
  const post = (payload: string, signature?: string) =>
    request.post('/api/stripe/webhook', {
      headers: {
        'content-type': 'application/json',
        'stripe-signature': signature ?? stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret! }),
      },
      data: payload,
    })

  const created = subscriptionEvent(me, `evt_e2e_${Date.now()}_a`, 'active')
  expect((await post(created, 't=1,v1=forged')).status()).toBe(400)
  const first = await post(created)
  expect(first.status()).toBe(200)
  expect(await (await post(created)).json()).toMatchObject({ duplicate: true })

  await page.reload()
  // Role locators skip the hidden copy React streams in before swapping it into place.
  await expect(page.getByRole('region', { name: 'Your membership' })).toContainText('You’re on Plus')
  await expect(page.getByRole('button', { name: 'Manage subscription' })).toBeVisible()
  // Plus members are offered Select, which switches through Stripe's prorated confirm screen.
  await expect(page.getByRole('button', { name: /Upgrade · \$159\.99/ })).toBeVisible()
  const { data: premium } = await admin.rpc('is_premium', { p_user: me })
  expect(premium).toBe(true)

  const canceled = subscriptionEvent(me, `evt_e2e_${Date.now()}_b`, 'canceled')
  expect((await post(canceled)).status()).toBe(200)
  await page.reload()
  await expect(page.getByRole('group', { name: 'Pick your plan' }).getByRole('radio')).toHaveCount(2)
  const { data: after } = await admin.rpc('is_premium', { p_user: me })
  expect(after).toBe(false)
})

function packEvent(userId: string, eventId: string, sessionId: string) {
  return JSON.stringify({
    id: eventId,
    object: 'event',
    api_version: '2026-11-18.endive',
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: 'checkout.session.completed',
    data: {
      object: {
        id: sessionId,
        object: 'checkout.session',
        mode: 'payment',
        payment_status: 'paid',
        status: 'complete',
        client_reference_id: userId,
        customer: `cus_e2e_${userId.slice(0, 8)}`,
        payment_intent: `pi_e2e_${userId.slice(0, 8)}`,
        metadata: { user_id: userId, pack: 'stars_12' },
      },
    },
  })
}

test('packs: a paid pack checkout credits stars exactly once', async ({ page, request }) => {
  test.skip(!webhookSecret, 'Set STRIPE_WEBHOOK_SECRET for the dev server and the test runner to test the webhook.')
  const email = uniqueEmail('packs')
  const me = await createMember({ email, name: 'Rowan', gender: 'man', showMe: ['woman'] })
  const stripe = new Stripe('sk_test_e2e_placeholder')
  const post = (payload: string) =>
    request.post('/api/stripe/webhook', {
      headers: {
        'content-type': 'application/json',
        'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret! }),
      },
      data: payload,
    })

  const sessionId = `cs_e2e_${Date.now()}`
  expect((await post(packEvent(me, `evt_e2e_${Date.now()}_p1`, sessionId))).status()).toBe(200)
  // Stripe can deliver the same purchase under a new event id (and the success page grants too).
  expect((await post(packEvent(me, `evt_e2e_${Date.now()}_p2`, sessionId))).status()).toBe(200)

  const { data: ledger } = await admin.from('credit_ledger').select('kind, delta, reason').eq('user_id', me)
  expect(ledger).toEqual([{ kind: 'star', delta: 12, reason: 'purchase' }])

  await signInWithEmail(page, email, '/premium')
  await expect(page.locator('#packs')).toContainText('You have 12 extra stars and 0 boosts.')
})
