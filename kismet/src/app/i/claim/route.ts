import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { claimPendingInvite } from '@/lib/server/referrals'

/**
 * Called by the email-code form right after sign-in: attaches the invite from the httpOnly cookie to the
 * account. A Route Handler rather than a Server Action, because the proxy sends signed-in visitors away
 * from /login and /signup, where that form lives. It answers nothing, so it can't be used to probe codes.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (origin && host && new URL(origin).host !== host) return new NextResponse(null, { status: 403 })

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (userId) await claimPendingInvite(userId)
  return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
