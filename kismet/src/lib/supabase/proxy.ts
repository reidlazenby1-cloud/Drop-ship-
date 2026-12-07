import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isProduction, publicEnv } from '@/lib/env'
import type { Database } from './database.types'
import { AGE_BLOCK_COOKIE, INVITE_COOKIE } from '@/lib/cookies'
import { normalizeInviteCode, REFERRAL_RULES } from '@/config/referrals'

const PROTECTED_PREFIXES = [
  '/today',
  '/verify',
  '/discover',
  '/likes',
  '/matches',
  '/profile',
  '/settings',
  '/notifications',
  '/onboarding',
  '/premium',
  '/invite',
  '/admin',
  '/u/',
]
const AUTH_PAGES = ['/login', '/signup']
/** A personal invite link: /i/<code>. */
const INVITE_PATH = /^\/i\/([^/]+)\/?$/

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`))
}

/**
 * Refreshes the Supabase session on every request and does the cheap, optimistic routing checks.
 * Real authorization happens next to the data (RLS + server-side checks).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  if (!publicEnv.supabaseUrl || !publicEnv.supabasePublishableKey) return response

  const supabase = createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value)
      },
    },
  })

  // Do not run code between createServerClient and getClaims: it refreshes the session.
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims?.sub)
  const { pathname, search } = request.nextUrl

  const redirectTo = (path: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone()
    url.pathname = path
    url.search = ''
    for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, v)
    const redirect = NextResponse.redirect(url)
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
    redirect.headers.set('Cache-Control', 'private, no-store')
    return redirect
  }

  if (!signedIn && isProtected(pathname)) {
    return redirectTo('/login', { next: `${pathname}${search}` })
  }
  // Members skip the marketing page and the auth pages: the app is their home.
  if (signedIn && (pathname === '/' || AUTH_PAGES.includes(pathname))) {
    return redirectTo('/discover')
  }
  if (!signedIn && pathname === '/signup' && request.cookies.get(AGE_BLOCK_COOKIE)) {
    return redirectTo('/age-restricted')
  }

  if (isProtected(pathname)) response.headers.set('Cache-Control', 'private, no-store')

  // Opening an invite link remembers the code for 30 days (the latest link wins). The server attaches it
  // to the account at sign-in and validates it there; the browser never reads it.
  const invite = normalizeInviteCode(INVITE_PATH.exec(pathname)?.[1])
  if (invite) {
    response.cookies.set(INVITE_COOKIE, invite, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: REFERRAL_RULES.cookie_days * 24 * 60 * 60,
      path: '/',
    })
  }
  if (pathname.startsWith('/i/')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
    response.headers.set('Cache-Control', 'private, no-store')
  }
  return response
}
