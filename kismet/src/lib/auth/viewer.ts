import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/database.types'

export type ProfileRow = Database['public']['Tables']['profiles']['Row']

export type Viewer = {
  id: string
  email: string | null
  profile: ProfileRow
}

/** The signed-in member and their own profile row (RLS: own row only). Memoized per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const sub = data?.claims?.sub
  if (!sub) return null
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', sub).maybeSingle()
  if (!profile) return null
  return { id: sub, email: typeof data.claims.email === 'string' ? data.claims.email : null, profile }
})

export async function requireViewer(next?: string): Promise<Viewer> {
  const viewer = await getViewer()
  if (!viewer) redirect(next ? `/login?next=${encodeURIComponent(next)}` : '/login')
  return viewer
}

/** For app routes: must be a fully onboarded member in good standing. */
export async function requireMember(next?: string): Promise<Viewer> {
  const viewer = await requireViewer(next)
  const { status } = viewer.profile
  if (status === 'onboarding') redirect('/onboarding')
  if (status === 'banned' || status === 'suspended') redirect('/account-status')
  return viewer
}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer('/admin')
  if (viewer.profile.role !== 'admin' || viewer.profile.status === 'banned') redirect('/discover')
  return viewer
}

export function homePathFor(profile: Pick<ProfileRow, 'status'> | null | undefined): string {
  if (!profile) return '/login'
  if (profile.status === 'onboarding') return '/onboarding'
  if (profile.status === 'banned' || profile.status === 'suspended') return '/account-status'
  return '/discover'
}
