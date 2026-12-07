import { createClient } from '@supabase/supabase-js'

export type HealthReport = {
  status: 'ok' | 'unavailable'
  database: 'ok' | 'unreachable' | 'not_configured'
  latencyMs: number
}

type Options = {
  supabaseUrl: string
  publishableKey: string
  /** Give up on a hung database quickly, so monitors see a fast 503 instead of their own timeout. */
  timeoutMs?: number
  fetch?: typeof fetch
}

/**
 * Pings the database with the cheapest query that still goes through the whole path a member's request
 * takes (API gateway, PostgREST, Postgres): one row of the public interests catalog, read with the
 * publishable key, so the check needs no secret and reads nothing private. Never throws, and never
 * reports error details (they can name hosts or internals).
 */
export async function checkHealth({
  supabaseUrl,
  publishableKey,
  timeoutMs = 3_000,
  fetch: fetchImpl,
}: Options): Promise<HealthReport> {
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  if (!supabaseUrl || !publishableKey) return { status: 'unavailable', database: 'not_configured', latencyMs: 0 }

  try {
    const supabase = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: fetchImpl ? { fetch: fetchImpl } : undefined,
    })
    const { error } = await supabase
      .from('interests')
      .select('id', { head: true })
      .limit(1)
      .abortSignal(AbortSignal.timeout(timeoutMs))
    if (error) return { status: 'unavailable', database: 'unreachable', latencyMs: elapsed() }
    return { status: 'ok', database: 'ok', latencyMs: elapsed() }
  } catch {
    return { status: 'unavailable', database: 'unreachable', latencyMs: elapsed() }
  }
}
