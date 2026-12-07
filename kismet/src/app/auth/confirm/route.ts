import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/auth/request'
import { claimPendingInvite } from '@/lib/server/referrals'

/** Email link fallback (token_hash flow) for clients that open links instead of typing the code. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const next = safeNext(url.searchParams.get('next'), '/discover')

  if (tokenHash && type) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    if (!error) {
      if (data.user) await claimPendingInvite(data.user.id)
      return NextResponse.redirect(`${url.origin}${next}`)
    }
  }
  return NextResponse.redirect(`${url.origin}/login?error=link`)
}
