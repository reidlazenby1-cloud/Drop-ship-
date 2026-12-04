import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { assertPublicEnv, publicEnv } from '@/lib/env'
import type { Database } from './database.types'

/** Supabase client bound to the signed-in member's session (RLS applies). */
export async function createClient() {
  assertPublicEnv()
  const cookieStore = await cookies()
  // Member data is per-request: keep it out of prerendered (and per-session prefetched) shells.
  // supabase-js reads the clock to validate tokens, which Cache Components only allows at request time.
  await connection()
  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options)
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy refreshes sessions.
        }
      },
    },
  })
}

export type ServerSupabase = Awaited<ReturnType<typeof createClient>>
