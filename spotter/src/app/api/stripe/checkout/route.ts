import { NextResponse, type NextRequest } from 'next/server'
import { getApiUser } from '@/lib/server/api'
import { ensureCustomer, getPlans, getStripe, isPlanKey } from '@/lib/server/billing'
import { SITE_URL } from '@/config/brand'

/** Starts Stripe Checkout for a Spotter Max plan (plain form POST, works without JavaScript). */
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
  if (!isPlanKey(planKey)) return NextResponse.redirect(new URL('/premium?error=plan', request.url), 303)
  const { plans } = await getPlans()
  const plan = plans.find((p) => p.key === planKey)
  if (!plan?.priceId) return NextResponse.redirect(new URL('/premium?error=unavailable', request.url), 303)

  // Already subscribed? Manage it instead of buying twice.
  const { data: existing } = await auth.supabase
    .from('subscriptions')
    .select('status')
    .eq('user_id', auth.userId)
    .maybeSingle()
  if (existing && ['active', 'trialing', 'past_due'].includes(existing.status ?? '')) {
    return NextResponse.redirect(new URL('/settings', request.url), 303)
  }

  const { data: claims } = await auth.supabase.auth.getClaims()
  const email = typeof claims?.claims.email === 'string' ? claims.claims.email : null
  try {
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
    return NextResponse.redirect(session.url!, 303)
  } catch (error) {
    console.error('[billing] checkout failed', error)
    return NextResponse.redirect(new URL('/premium?error=checkout', request.url), 303)
  }
}
