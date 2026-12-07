import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { processSelfie } from '@/lib/server/images'
import { getApiUser, jsonError } from '@/lib/server/api'
import { BODY_TOO_LARGE, readUploadForm } from '@/lib/server/body'
import { friendlyError } from '@/lib/errors'

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024

/**
 * Receives the verification selfie for the member's open pose: strips metadata, stores it in the private
 * verification bucket and queues it for review. Only the server (service role) can read that bucket.
 * Each upload gets its own file, so nothing can replace or delete a selfie that is already under review.
 */
export async function POST(request: Request) {
  const auth = await getApiUser()
  if (!auth) return jsonError(401, 'not_authenticated')
  if (!['active', 'paused'].includes(auth.profile.status)) return jsonError(403, 'account_not_active')

  const admin = createAdminClient()
  const { data: allowed } = await admin.rpc('rate_limit_hit', {
    p_bucket: `upload:selfie:${auth.userId}`,
    p_max: 12,
    p_window_seconds: 86400,
  })
  if (allowed === false) return jsonError(429, 'rate_limited', friendlyError('rate_limited'))

  const form = await readUploadForm(request, MAX_UPLOAD_BYTES)
  if (form === BODY_TOO_LARGE) return jsonError(413, 'file_too_large', 'That photo is over 12 MB.')
  const id = z.uuid().safeParse(form?.get('id'))
  const file = form?.get('file')
  if (!id.success) return jsonError(400, 'verification_not_found', friendlyError('verification_not_found'))
  if (!(file instanceof File)) return jsonError(400, 'missing_file', 'Take a selfie first.')
  if (file.size > MAX_UPLOAD_BYTES) return jsonError(413, 'file_too_large', 'That photo is over 12 MB.')

  // Only the member's own open pose takes a selfie (submit_verification checks again, atomically).
  const { data: open } = await admin
    .from('verifications')
    .select('status')
    .eq('id', id.data)
    .eq('user_id', auth.userId)
    .maybeSingle()
  if (!open) return jsonError(404, 'verification_not_found', friendlyError('verification_not_found'))
  if (open.status !== 'awaiting_photo')
    return jsonError(409, 'verification_not_open', friendlyError('verification_not_open'))

  let selfie: Buffer
  try {
    selfie = await processSelfie(Buffer.from(await file.arrayBuffer()))
  } catch (error) {
    const small = error instanceof Error && error.message === 'image_too_small'
    return jsonError(
      422,
      small ? 'image_too_small' : 'invalid_image',
      small ? 'That photo is too small. Move closer to the camera.' : "That file isn't a photo we can use.",
    )
  }

  const path = `${auth.userId}/${id.data}-${randomUUID()}.jpg`
  const bucket = admin.storage.from('verification')
  const { error: uploadError } = await bucket.upload(path, selfie, { contentType: 'image/jpeg', upsert: false })
  if (uploadError) {
    console.error('[verification] upload failed', uploadError.message)
    return jsonError(500, 'upload_failed', 'Upload failed. Try again.')
  }

  const { data, error } = await admin.rpc('submit_verification', { p_user: auth.userId, p_id: id.data, p_path: path })
  if (error) {
    // This upload's own file: nothing else points at it.
    await bucket.remove([path])
    const code = error.message.match(/^[a-z_]+$/)?.[0] ?? 'submit_failed'
    return jsonError(409, code, friendlyError(error))
  }
  return NextResponse.json(data, { status: 201, headers: { 'Cache-Control': 'no-store' } })
}
