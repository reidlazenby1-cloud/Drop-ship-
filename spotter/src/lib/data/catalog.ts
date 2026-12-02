import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { publicEnv } from '@/lib/env'
import type { Database } from '@/lib/supabase/database.types'

export type PromptOption = { id: string; body: string; category: string; placeholder: string }
export type InterestOption = { id: string; label: string; emoji: string; category: string }
export type StyleOption = { id: string; label: string; emoji: string }
export type Catalog = { prompts: PromptOption[]; interests: InterestOption[]; styles: StyleOption[] }

/** Prompts, interests and training styles. Public reference data, cached for a day. */
export async function getCatalog(): Promise<Catalog> {
  'use cache'
  cacheLife('days')
  cacheTag('catalog')
  const supabase = createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const [prompts, interests, styles] = await Promise.all([
    supabase.from('prompts').select('id, body, category, placeholder').eq('is_active', true).order('sort_order'),
    supabase.from('interests').select('id, label, emoji, category').eq('is_active', true).order('sort_order'),
    supabase.from('training_styles').select('id, label, emoji').eq('is_active', true).order('sort_order'),
  ])
  if (prompts.error || interests.error || styles.error) {
    throw new Error(`Failed to load catalog: ${(prompts.error ?? interests.error ?? styles.error)?.message}`)
  }
  return { prompts: prompts.data, interests: interests.data, styles: styles.data }
}
