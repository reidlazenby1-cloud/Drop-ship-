import 'server-only'
import Stripe from 'stripe'
import { optionalServerEnv } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'

let stripe: Stripe | null = null

export function getStripe(): Stripe | null {
  const key = optionalServerEnv('STRIPE_SECRET_KEY')
  if (!key) return null
  stripe ??= new Stripe(key, { appInfo: { name: 'Spotter' } })
  return stripe
}

/** Used on account deletion: stop billing immediately so nobody pays for a deleted account. */
export async function cancelSubscriptionsForUser(userId: string) {
  const client = getStripe()
  if (!client) return
  const { data } = await createAdminClient()
    .from('subscriptions')
    .select('stripe_subscription_id, status')
    .eq('user_id', userId)
    .maybeSingle()
  if (data?.stripe_subscription_id && ['active', 'trialing', 'past_due', 'unpaid'].includes(data.status ?? '')) {
    try {
      await client.subscriptions.cancel(data.stripe_subscription_id)
    } catch (error) {
      console.error('[billing] failed to cancel subscription on delete', error)
    }
  }
}
