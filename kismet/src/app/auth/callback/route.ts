import { NextResponse, type NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { homePathFor } from '@/lib/auth/viewer'
import { safeNext } from '@/lib/auth/request'
import { closeUnderageAccount } from '@/lib/server/underage'
import { claimPendingInvite } from '@/lib/server/referrals'
import { DOB_COOKIE } from '@/lib/cookies'

/** OAuth (PKCE) callback: exchange the code, apply the birthday from the signup gate, route the member. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = safeNext(url.searchParams.get('next'), '')
  const origin = url.origin

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth`)
  }

  const supabase = await createClient()
  const { data: exchanged, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !exchanged.user) {
    return NextResponse.redirect(`${origin}/login?error=link`)
  }

  const store = await cookies()
  const pendingDob = store.get(DOB_COOKIE)?.value
  const { data: profile } = await supabase
    .from('profiles')
    .select('status, birthdate')
    .eq('id', exchanged.user.id)
    .maybeSingle()

  if (profile && !profile.birthdate && pendingDob) {
    const { data: result } = await supabase.rpc('set_birthdate', { p_birthdate: pendingDob })
    if (result === 'underage') {
      await supabase.auth.signOut()
      await closeUnderageAccount(exchanged.user.id)
      return NextResponse.redirect(`${origin}/age-restricted`)
    }
    store.delete(DOB_COOKIE)
  }

  if (profile?.status === 'banned') {
    await supabase.auth.signOut()
    return NextResponse.redirect(`${origin}/login?error=closed`)
  }

  // A pending invite (from /i/<code>) belongs to the new account; the database ignores it for older ones.
  if (profile?.status === 'onboarding') await claimPendingInvite(exchanged.user.id)

  const destination = profile?.status === 'onboarding' ? '/onboarding' : next || homePathFor(profile)
  return NextResponse.redirect(`${origin}${destination}`)
}
