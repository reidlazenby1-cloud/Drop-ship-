import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { processProfilePhoto } from '@/lib/server/images'
import { getApiUser, jsonError } from '@/lib/server/api'
import { BODY_TOO_LARGE, readUploadForm } from '@/lib/server/body'
import { publicPhotoUrl, MAX_PHOTOS } from '@/lib/photos'
import { friendlyError } from '@/lib/errors'

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024

/** Upload a profile photo: validate, strip metadata, resize, store, register (pending or auto-approved). */
export async function POST(request: Request) {
  const auth = await getApiUser()
  if (!auth) return jsonError(401, 'not_authenticated')
  if (auth.profile.status === 'banned' || auth.profile.status === 'suspended')
    return jsonError(403, 'account_not_active')

  const admin = createAdminClient()
  const { data: allowed } = await admin.rpc('rate_limit_hit', {
    p_bucket: `upload:photo:${auth.userId}`,
    p_max: 40,
    p_window_seconds: 3600,
  })
  if (allowed === false) return jsonError(429, 'rate_limited', friendlyError('rate_limited'))

  const form = await readUploadForm(request, MAX_UPLOAD_BYTES)
  if (form === BODY_TOO_LARGE) return jsonError(413, 'file_too_large', 'That photo is over 12 MB. Try a smaller one.')
  const file = form?.get('file')
  if (!(file instanceof File)) return jsonError(400, 'missing_file', 'Pick a photo to upload.')
  if (file.size > MAX_UPLOAD_BYTES)
    return jsonError(413, 'file_too_large', 'That photo is over 12 MB. Try a smaller one.')

  const { count } = await auth.supabase
    .from('photos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', auth.userId)
  if ((count ?? 0) >= MAX_PHOTOS) return jsonError(409, 'photo_limit', friendlyError('photo_limit'))

  let processed
  try {
    processed = await processProfilePhoto(Buffer.from(await file.arrayBuffer()))
  } catch (error) {
    const code = error instanceof Error ? error.message : 'invalid_image'
    return jsonError(
      422,
      code,
      code === 'image_too_small'
        ? 'That photo is too small. Use one at least 320px wide.'
        : "That file isn't a photo we can use.",
    )
  }

  const { data: config } = await admin.from('app_config').select('auto_approve_photos').eq('id', 1).single()
  const approved = Boolean(config?.auto_approve_photos)
  const bucket = approved ? 'photos' : 'photo-review'
  const id = randomUUID()
  const path = `${auth.userId}/${id}.jpg`
  const thumbPath = `${auth.userId}/${id}_t.jpg`

  const storage = admin.storage.from(bucket)
  const uploads = await Promise.all([
    storage.upload(path, processed.full, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }),
    storage.upload(thumbPath, processed.thumb, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }),
  ])
  const uploadError = uploads.find((u) => u.error)?.error
  if (uploadError) {
    await storage.remove([path, thumbPath])
    console.error('[photos] upload failed', uploadError.message)
    return jsonError(500, 'upload_failed', 'Upload failed. Try again.')
  }

  const { data: photo, error } = await admin.rpc('register_photo', {
    p_user: auth.userId,
    p_path: path,
    p_thumb_path: thumbPath,
    p_blur: processed.blurDataUrl,
    p_width: processed.width,
    p_height: processed.height,
    p_force_status: approved ? 'approved' : 'pending',
  })
  if (error || !photo) {
    await storage.remove([path, thumbPath])
    return jsonError(400, 'register_failed', friendlyError(error))
  }

  let url = publicPhotoUrl(path)
  let thumbUrl = publicPhotoUrl(thumbPath)
  if (!approved) {
    const { data: signed } = await auth.supabase.storage
      .from('photo-review')
      .createSignedUrls([path, thumbPath], 60 * 60 * 6)
    url = signed?.[0]?.signedUrl ?? null
    thumbUrl = signed?.[1]?.signedUrl ?? null
  }

  return NextResponse.json(
    {
      photo: {
        id: photo.id,
        position: photo.position,
        status: photo.status,
        blur: photo.blur_data_url,
        url,
        thumbUrl,
      },
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  )
}
