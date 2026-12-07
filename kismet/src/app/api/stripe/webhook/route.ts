import { NextResponse, type NextRequest } from 'next/server'
import type Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { getStripe, grantPackFromSession, reversePackForPaymentIntent, syncSubscription } from '@/lib/server/billing'
import { optionalServerEnv } from '@/lib/env'

/**
 * Stripe webhook. Verifies the signature against the raw body, records each event id once (Stripe
 * retries; we never double-process), and mirrors subscription state into the database, newest event
 * per subscription wins (Stripe doesn't guarantee delivery order). If handling
 * fails, the event id is released and a 500 tells Stripe to retry. Pack purchases are credited to the
 * ledger keyed on the Checkout session, so they are granted once however often Stripe retries.
 *
 * Subscribe the endpoint to: checkout.session.completed, checkout.session.async_payment_succeeded,
 * customer.subscription.created, customer.subscription.updated, customer.subscription.deleted,
 * charge.refunded.
 */
export async function POST(request: NextRequest) {
  const client = getStripe()
  const secret = optionalServerEnv('STRIPE_WEBHOOK_SECRET')
  if (!client || !secret) return NextResponse.json({ error: 'billing not configured' }, { status: 503 })

  const signature = request.headers.get('stripe-signature')
  const body = await request.text()
  let event: Stripe.Event
  try {
    event = await client.webhooks.constructEventAsync(body, signature ?? '', secret)
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: isNew, error: recordError } = await admin.rpc('record_stripe_event', {
    p_event_id: event.id,
    p_type: event.type,
  })
  if (recordError) return NextResponse.json({ error: 'storage unavailable' }, { status: 500 })
  if (!isNew) return NextResponse.json({ received: true, duplicate: true })

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        const userId = session.client_reference_id ?? session.metadata?.user_id
        const customer = typeof session.customer === 'string' ? session.customer : session.customer?.id
        if (userId && customer) await admin.rpc('set_stripe_customer', { p_user: userId, p_customer: customer })
        // Card payments are paid by now; bank debits finish later (async_payment_succeeded).
        await grantPackFromSession(session)
        break
      }
      case 'checkout.session.async_payment_succeeded':
        await grantPackFromSession(event.data.object)
        break
      case 'charge.refunded': {
        const charge = event.data.object
        const intent = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id
        // Only full refunds take credits back; partial refunds are goodwill.
        if (intent && charge.refunded) await reversePackForPaymentIntent(client, intent)
        break
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        // Stripe doesn't deliver in order and retries for days: only apply news at least as fresh as what
        // this subscription already shows, so a late "active" can't undo a cancellation.
        const sub = event.data.object
        const { data: fresh, error } = await admin.rpc('claim_subscription_event', {
          p_subscription: sub.id,
          p_event_at: new Date(event.created * 1000).toISOString(),
        })
        if (error) throw error
        if (fresh) await syncSubscription(sub)
        break
      }
      default:
        break
    }
  } catch (error) {
    console.error('[stripe] webhook handling failed', event.type, error)
    await admin.rpc('forget_stripe_event', { p_event_id: event.id })
    return NextResponse.json({ error: 'handler failed' }, { status: 500 })
  }
  return NextResponse.json({ received: true })
}
