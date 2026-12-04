import 'server-only'
import type { ServerSupabase } from '@/lib/supabase/server'
import { publicPhotoUrl } from '@/lib/photos'

export type MyPhoto = {
  id: string
  position: number
  status: 'pending' | 'approved' | 'rejected'
  blur: string
  url: string | null
  thumbUrl: string | null
}

export type MyPromptAnswer = { prompt_id: string; answer: string; position: number }

/** Your own photos in order. Approved ones use CDN URLs; pending ones get short-lived signed URLs. */
export async function getMyPhotos(supabase: ServerSupabase, userId: string): Promise<MyPhoto[]> {
  const { data, error } = await supabase
    .from('photos')
    .select('id, position, status, blur_data_url, path, thumb_path')
    .eq('user_id', userId)
    .order('position')
  if (error) throw error
  const pending = data.filter((p) => p.status !== 'approved')
  const signed = new Map<string, string>()
  if (pending.length) {
    const paths = pending.flatMap((p) => [p.path, p.thumb_path])
    const { data: urls } = await supabase.storage.from('photo-review').createSignedUrls(paths, 60 * 60 * 6)
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl)
  }
  return data.map((p) => ({
    id: p.id,
    position: p.position,
    status: p.status,
    blur: p.blur_data_url,
    url: p.status === 'approved' ? publicPhotoUrl(p.path) : (signed.get(p.path) ?? null),
    thumbUrl: p.status === 'approved' ? publicPhotoUrl(p.thumb_path) : (signed.get(p.thumb_path) ?? null),
  }))
}

export async function getMyPrompts(supabase: ServerSupabase, userId: string): Promise<MyPromptAnswer[]> {
  const { data, error } = await supabase
    .from('profile_prompts')
    .select('prompt_id, answer, position')
    .eq('user_id', userId)
    .order('position')
  if (error) throw error
  return data
}
