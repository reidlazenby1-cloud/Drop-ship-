import 'server-only'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export function jsonError(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: code, message: message ?? code },
    { status, headers: { 'Cache-Control': 'no-store' } },
  )
}

/** Resolves the signed-in member for API routes. Returns null when unauthenticated. */
export async function getApiUser() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) return null
  const { data: profile } = await supabase.from('profiles').select('id, status, role').eq('id', userId).maybeSingle()
  if (!profile) return null
  return { supabase, userId, profile }
}
