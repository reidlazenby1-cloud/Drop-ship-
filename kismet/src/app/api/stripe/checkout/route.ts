import { NextResponse, after, type NextRequest } from 'next/server'
import { getApiUser } from '@/lib/server/api'
import { trackServerEvent } from '@/lib/analytics/server'
import { ensureCustomer, getPacks, getPlans, getStripe, isPlanKey } from '@/lib/server/billing'
import { isPackKey } from '@/config/packs'
import { SITE_URL } from '@/config/brand'

/**
 * Starts Stripe Checkout (plain form POST, works without JavaScript):
 *  - `plan`: a Plus or Select subscription. Members who already subscribe are sent to Stripe's
 *    "confirm update" screen instead, which shows the prorated price before switching tiers.
 *  - `pack`: a one-time pack of stars or boosts, credited by the webhook.
 */
export async function POST(request: NextRequest) {
  const auth = await getApiUser()
  if (!auth) return NextResponse.redirect(new URL('/login?next=/premium', request.url), 303)
  if (auth.profile.status !== 'active' && auth.profile.status !== 'paused') {
    return NextResponse.redirect(new URL('/discover', request.url), 303)
  }
  const client = getStripe()
  if (!client) return NextResponse.redirect(new URL('/premium?error=unavailable', request.url), 303)

  const form = await request.formData()
  const planKey = form.get('plan')
  const packKey = form.get('pack')
  const back = (error: string) => NextResponse.redirect(new URL(`/premium?error=${error}`, request.url), 303)

  const { data: claims } = await auth.supabase.auth.getClaims()
  const email = typeof claims?.claims.email === 'string' ? claims.claims.email : null

  try {
    if (isPackKey(packKey)) {
      const { packs } = await getPacks()
      const pack = packs.find((p) => p.key === packKey)
      if (!pack?.priceId) return back('unavailable')
      const customer = await ensureCustomer(client, auth.userId, email)
      const session = await client.checkout.sessions.create({
        mode: 'payment',
        customer,
        client_reference_id: auth.userId,
        line_items: [{ price: pack.priceId, quantity: 1 }],
        allow_promotion_codes: true,
        billing_address_collection: 'auto',
        customer_update: { address: 'auto' },
        automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
        metadata: { user_id: auth.userId, pack: pack.key },
        payment_intent_data: { metadata: { user_id: auth.userId, pack: pack.key } },
        success_url: `${SITE_URL}/premium/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${SITE_URL}/premium?canceled=1#packs`,
      })
      after(() => trackServerEvent(auth.userId, 'checkout_start', { pack: pack.key, flow: 'checkout' }))
      return NextResponse.redirect(session.url!, 303)
    }

    if (!isPlanKey(planKey)) return back('plan')
    const { plans } = await getPlans()
    const plan = plans.find((p) => p.key === planKey)
    if (!plan?.priceId) return back('unavailable')

    const { data: existing } = await auth.supabase
      .from('subscriptions')
      .select('status, plan, stripe_subscription_id, stripe_customer_id')
      .eq('user_id', auth.userId)
      .maybeSingle()
    if (existing && ['active', 'trialing', 'past_due'].includes(existing.status ?? '')) {
      // Already a member: switching plan or tier goes through Stripe's confirm screen (with proration).
      if (existing.plan === plan.key || !existing.stripe_subscription_id || !existing.stripe_customer_id) {
        return NextResponse.redirect(new URL('/settings', request.url), 303)
      }
      const subscription = await client.subscriptions.retrieve(existing.stripe_subscription_id)
      const item = subscription.items.data[0]
      if (!item) return NextResponse.redirect(new URL('/settings', request.url), 303)
      const portal = await client.billingPortal.sessions.create({
        customer: existing.stripe_customer_id,
        return_url: `${SITE_URL}/premium`,
        flow_data: {
          type: 'subscription_update_confirm',
          subscription_update_confirm: {
            subscription: subscription.id,
            items: [{ id: item.id, price: plan.priceId, quantity: 1 }],
          },
          after_completion: { type: 'redirect', redirect: { return_url: `${SITE_URL}/premium?switched=1` } },
        },
      })
      after(() => trackServerEvent(auth.userId, 'checkout_start', { plan: plan.key, flow: 'switch' }))
      return NextResponse.redirect(portal.url, 303)
    }

    const customer = await ensureCustomer(client, auth.userId, email)
    const session = await client.checkout.sessions.create({
      mode: 'subscription',
      customer,
      client_reference_id: auth.userId,
      line_items: [{ price: plan.priceId, quantity: 1 }],
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      customer_update: { address: 'auto' },
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
      subscription_data: { metadata: { user_id: auth.userId, plan: plan.key } },
      metadata: { user_id: auth.userId, plan: plan.key },
      success_url: `${SITE_URL}/premium/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/premium?canceled=1`,
    })
    after(() => trackServerEvent(auth.userId, 'checkout_start', { plan: plan.key, flow: 'checkout' }))
    return NextResponse.redirect(session.url!, 303)
  } catch (error) {
    console.error('[billing] checkout failed', error)
    return back('checkout')
  }
}
