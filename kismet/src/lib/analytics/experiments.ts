import 'server-only'
import type { ServerSupabase } from '@/lib/supabase/server'

/**
 * The signed-in member's variant in a server-side experiment, logging their first exposure.
 *
 * Returns null (show the default experience) when the experiment doesn't exist, is paused, or was
 * configured with a variant this code doesn't know. Variants are deterministic per member, so a page
 * can call this on every render; only the first call is logged. Never throws.
 *
 *   const copy = await getVariant(supabase, 'paywall_copy', ['control', 'social_proof'] as const)
 *   if (copy === 'social_proof') ...
 */
export async function getVariant<const V extends string>(
  supabase: ServerSupabase,
  experiment: string,
  variants: readonly V[],
): Promise<V | null> {
  try {
    const { data, error } = await supabase.rpc('get_experiment_variant', { p_experiment: experiment })
    if (error) {
      console.error(`experiments: ${experiment} unavailable:`, error.message)
      return null
    }
    if (data == null) return null
    if (!(variants as readonly string[]).includes(data)) {
      console.error(`experiments: ${experiment} returned unknown variant "${data}"`)
      return null
    }
    return data as V
  } catch (error) {
    console.error(`experiments: ${experiment} unavailable:`, error instanceof Error ? error.message : error)
    return null
  }
}
