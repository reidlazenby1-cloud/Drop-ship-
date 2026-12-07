import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { processChatImage } from '@/lib/server/images'
import { getApiUser, jsonError } from '@/lib/server/api'
import { BODY_TOO_LARGE, readUploadForm } from '@/lib/server/body'
import { friendlyError } from '@/lib/errors'

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024

/**
 * Sends a photo in a chat: re-encodes it (stripping EXIF/GPS), stores it privately under the match,
 * then sends the message as the member so every database rule (participants only, no photos until
 * the other person has replied, rate limits) still applies.
 */
export async function POST(request: Request, ctx: RouteContext<'/api/chat/[matchId]/images'>) {
  const { matchId } = await ctx.params
  const auth = await getApiUser()
  if (!auth) return jsonError(401, 'not_authenticated')

  const { data: allowed } = await auth.supabase.rpc('is_match_participant', { p_match_id: matchId })
  if (!allowed) return jsonError(403, 'match_unavailable', friendlyError('match_unavailable'))

  // Photos unlock once the other person has replied (checked again in send_message).
  const { data: match } = await auth.supabase.rpc('get_match', { p_match_id: matchId })
  const theyReplied = Boolean((match as { they_replied?: boolean } | null)?.they_replied)
  if (!theyReplied) return jsonError(403, 'first_message_image', friendlyError('first_message_image'))

  const admin = createAdminClient()
  const { data: underLimit } = await admin.rpc('rate_limit_hit', {
    p_bucket: `upload:chat:${auth.userId}`,
    p_max: 60,
    p_window_seconds: 3600,
  })
  if (underLimit === false) return jsonError(429, 'rate_limited', friendlyError('rate_limited'))

  const form = await readUploadForm(request, MAX_UPLOAD_BYTES)
  if (form === BODY_TOO_LARGE) return jsonError(413, 'file_too_large', 'That photo is over 12 MB.')
  const file = form?.get('file')
  if (!(file instanceof File)) return jsonError(400, 'missing_file', 'Pick a photo to send.')
  if (file.size > MAX_UPLOAD_BYTES) return jsonError(413, 'file_too_large', 'That photo is over 12 MB.')

  let processed
  try {
    processed = await processChatImage(Buffer.from(await file.arrayBuffer()))
  } catch {
    return jsonError(422, 'invalid_image', "That file isn't a photo we can send.")
  }

  const path = `${matchId}/${randomUUID()}.jpg`
  const { error: uploadError } = await admin.storage
    .from('chat-media')
    .upload(path, processed.data, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (uploadError) return jsonError(500, 'upload_failed', 'Upload failed. Try again.')

  const { data: message, error } = await auth.supabase.rpc('send_message', {
    p_match_id: matchId,
    p_image_path: path,
    p_image_width: processed.width,
    p_image_height: processed.height,
  })
  if (error) {
    await admin.storage.from('chat-media').remove([path])
    return jsonError(400, 'send_failed', friendlyError(error))
  }

  const { data: signed } = await auth.supabase.storage.from('chat-media').createSignedUrl(path, 60 * 60 * 12)
  return NextResponse.json(
    { message, url: signed?.signedUrl ?? null },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  )
}
