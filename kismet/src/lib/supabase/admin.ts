import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { assertPublicEnv, publicEnv, serverEnv } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Service-role client. Bypasses RLS: only use it in server code that has already authorized the
 * caller (webhooks, cron, photo processing, admin actions after an is_admin check).
 */
export function createAdminClient() {
  assertPublicEnv()
  return createClient<Database>(publicEnv.supabaseUrl, serverEnv('SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

export type AdminSupabase = ReturnType<typeof createAdminClient>
