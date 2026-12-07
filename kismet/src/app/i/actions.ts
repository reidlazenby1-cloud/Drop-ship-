'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { claimPendingInvite } from '@/lib/server/referrals'

/** The invite page's button for someone who already signed up and is still building their profile. */
export async function continueWithInvite(): Promise<void> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) redirect('/signup')
  await claimPendingInvite(userId)
  redirect('/onboarding')
}
