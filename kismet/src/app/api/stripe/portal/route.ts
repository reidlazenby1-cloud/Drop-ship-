import { NextResponse, type NextRequest } from 'next/server'
import { getApiUser } from '@/lib/server/api'
import { getStripe } from '@/lib/server/billing'
import { SITE_URL } from '@/config/brand'

/** Opens the Stripe customer portal (cancel, switch plan, update card, invoices). */
export async function POST(request: NextRequest) {
  const auth = await getApiUser()
  if (!auth) return NextResponse.redirect(new URL('/login?next=/settings', request.url), 303)
  const client = getStripe()
  const { data } = await auth.supabase
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', auth.userId)
    .maybeSingle()
  if (!client || !data?.stripe_customer_id) return NextResponse.redirect(new URL('/premium', request.url), 303)
  try {
    const session = await client.billingPortal.sessions.create({
      customer: data.stripe_customer_id,
      return_url: `${SITE_URL}/settings`,
    })
    return NextResponse.redirect(session.url, 303)
  } catch (error) {
    console.error('[billing] portal failed', error)
    return NextResponse.redirect(new URL('/settings?billing=error', request.url), 303)
  }
}
