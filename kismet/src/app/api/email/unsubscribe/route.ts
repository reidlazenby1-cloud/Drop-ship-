import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyUnsubscribeToken, type EmailKind } from '@/lib/server/tokens'

/** Match and message emails live on the profile; lifecycle emails have their own switches. */
async function unsubscribe(token: string | null): Promise<EmailKind | null> {
  const parsed = token ? verifyUnsubscribeToken(token) : null
  if (!parsed) return null
  const admin = createAdminClient()
  const { userId, kind } = parsed
  const calls = []
  if (kind === 'match' || kind === 'message' || kind === 'all') {
    calls.push(admin.rpc('set_email_preference', { p_user: userId, p_kind: kind, p_enabled: false }))
  }
  if (kind === 'likes_digest' || kind === 'reminders' || kind === 'winback' || kind === 'all') {
    calls.push(
      admin.rpc('set_lifecycle_email_preference', {
        p_user: userId,
        p_kind: kind === 'all' ? 'all_email' : kind,
        p_enabled: false,
      }),
    )
  }
  const results = await Promise.all(calls)
  return results.some((r) => r.error) ? null : kind
}

/** Link click from an email. */
export async function GET(request: NextRequest) {
  const kind = await unsubscribe(request.nextUrl.searchParams.get('token'))
  const url = new URL('/email/unsubscribed', request.url)
  url.searchParams.set('status', kind ? 'ok' : 'invalid')
  if (kind) url.searchParams.set('kind', kind)
  return NextResponse.redirect(url, { status: 303 })
}

/** One-click unsubscribe (RFC 8058) from the mail client's own button. */
export async function POST(request: NextRequest) {
  const kind = await unsubscribe(request.nextUrl.searchParams.get('token'))
  return new NextResponse(kind ? 'Unsubscribed' : 'Invalid link', { status: kind ? 200 : 400 })
}
