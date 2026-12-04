import 'server-only'
import type { ServerSupabase } from '@/lib/supabase/server'
import type { Viewer } from '@/lib/auth/viewer'
import type { Entitlements, ViewerSummary } from '@/lib/types'
import { publicPhotoUrl } from '@/lib/photos'

export async function getEntitlements(supabase: ServerSupabase): Promise<Entitlements> {
  const { data, error } = await supabase.rpc('get_entitlements')
  if (error) throw error
  return data as unknown as Entitlements
}

export async function getViewerSummary(supabase: ServerSupabase, viewer: Viewer): Promise<ViewerSummary> {
  const { data: cover } = await supabase
    .from('photos')
    .select('thumb_path, status')
    .eq('user_id', viewer.id)
    .eq('status', 'approved')
    .order('position')
    .limit(1)
    .maybeSingle()
  const p = viewer.profile
  return {
    id: viewer.id,
    name: p.display_name ?? '',
    looking_for: p.looking_for,
    kids: p.kids,
    drinking: p.drinking,
    smoking: p.smoking,
    interests: p.interests,
    distance_unit: p.distance_unit === 'km' ? 'km' : 'mi',
    thumb_url: cover ? publicPhotoUrl(cover.thumb_path) : null,
  }
}

export async function getUnreadCounts(supabase: ServerSupabase) {
  const { data } = await supabase.rpc('get_unread_counts')
  const counts = (data ?? {}) as { notifications?: number; messages?: number; likes?: number }
  return { notifications: counts.notifications ?? 0, messages: counts.messages ?? 0, likes: counts.likes ?? 0 }
}
