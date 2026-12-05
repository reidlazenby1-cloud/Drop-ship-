import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { publicEnv } from '@/lib/env'
import type { Database } from './database.types'
import { AGE_BLOCK_COOKIE } from '@/lib/cookies'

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
  '/admin',
  '/u/',
]
const AUTH_PAGES = ['/login', '/signup']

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
  return response
}
