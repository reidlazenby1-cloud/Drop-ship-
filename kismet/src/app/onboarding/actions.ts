'use server'

import { createClient } from '@/lib/supabase/server'
import { closeUnderageAccount } from '@/lib/server/underage'

/** Called after the database reports an under-18 birthday: sign out and delete the account. */
export async function closeUnderageAction(): Promise<void> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) return
  const { data: profile } = await supabase
    .from('profiles')
    .select('status, status_reason')
    .eq('id', userId)
    .maybeSingle()
  if (profile?.status !== 'banned' || profile.status_reason !== 'underage_self_reported') return
  await supabase.auth.signOut()
  await closeUnderageAccount(userId)
}
