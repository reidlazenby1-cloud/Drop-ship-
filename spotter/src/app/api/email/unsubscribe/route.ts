import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyUnsubscribeToken } from '@/lib/server/tokens'

async function unsubscribe(token: string | null) {
  const parsed = token ? verifyUnsubscribeToken(token) : null
  if (!parsed) return null
  const { error } = await createAdminClient().rpc('set_email_preference', {
    p_user: parsed.userId,
    p_kind: parsed.kind,
    p_enabled: false,
  })
  return error ? null : parsed.kind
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
