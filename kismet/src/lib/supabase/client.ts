'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { publicEnv } from '@/lib/env'
import type { Database } from './database.types'

let browserClient: SupabaseClient<Database> | undefined

/** Browser client (singleton). Session lives in cookies so the server sees it too. */
export function getSupabaseBrowser() {
  if (!browserClient) {
    browserClient = createBrowserClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey)
  }
  return browserClient
}
