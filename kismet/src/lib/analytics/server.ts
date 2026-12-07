import 'server-only'
import type { Json } from '@/lib/supabase/database.types'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Records a server-side event for a member (route handlers, webhooks, server actions). Most server
 * events come from database triggers; use this only for moments no table records, like a Stripe
 * Checkout session being created. Never throws: analytics must not fail the request it describes.
 * Call it inside `after()` so it runs once the response is on its way.
 */
export async function trackServerEvent(userId: string, name: string, props: { [key: string]: Json } = {}) {
  try {
    const { error } = await createAdminClient().rpc('track_event', { p_user: userId, p_name: name, p_props: props })
    if (error) console.error(`analytics: ${name} not recorded:`, error.message)
  } catch (error) {
    console.error(`analytics: ${name} not recorded:`, error instanceof Error ? error.message : error)
  }
}
