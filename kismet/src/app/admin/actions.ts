'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/viewer'
import { friendlyError } from '@/lib/errors'
import type { Database } from '@/lib/supabase/database.types'

type Result = { ok: true } | { ok: false; error: string }
type ReportStatus = Database['public']['Enums']['report_status']

/** Approve moves files from the private review bucket to the public CDN bucket; reject deletes them. */
async function reviewOne(photoId: string, approve: boolean, reason?: string): Promise<Result> {
  const supabase = await createClient()
  const admin = createAdminClient()
  const { data, error } = await supabase.rpc('admin_review_photo', {
    p_photo_id: photoId,
    p_approve: approve,
    p_reason: reason,
  })
  if (error || !data) return { ok: false, error: friendlyError(error) }
  const result = data as { status: string; previous_status: string; paths: string[] }
  if (approve && result.previous_status !== 'approved') {
    for (const path of result.paths) {
      const { error: moveError } = await admin.storage
        .from('photo-review')
        .move(path, path, { destinationBucket: 'photos' })
      if (moveError) console.error('[admin] move failed', path, moveError.message)
    }
  }
  if (!approve) {
    const bucket = result.previous_status === 'approved' ? 'photos' : 'photo-review'
    await admin.storage.from(bucket).remove(result.paths)
  }
  return { ok: true }
}

export async function reviewPhotoAction(photoId: string, approve: boolean, reason?: string): Promise<Result> {
  await requireAdmin()
  const result = await reviewOne(photoId, approve, reason)
  revalidatePath('/admin/photos')
  revalidatePath('/admin')
  return result
}

export async function bulkApproveAction(photoIds: string[]): Promise<Result> {
  await requireAdmin()
  for (const id of photoIds.slice(0, 200)) {
    const result = await reviewOne(id, true)
    if (!result.ok) return result
  }
  revalidatePath('/admin/photos')
  revalidatePath('/admin')
  return { ok: true }
}

export async function setUserStatusAction(
  userId: string,
  action: 'suspend' | 'ban' | 'reinstate' | 'hide' | 'unhide',
  reason: string,
  days?: number,
): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_set_user_status', {
    p_user: userId,
    p_action: action,
    p_reason: reason,
    p_days: days,
  })
  if (error) return { ok: false, error: friendlyError(error) }
  // Bans also lock the auth account so no new session can be created; reinstating lifts it.
  const admin = createAdminClient()
  if (action === 'ban') await admin.auth.admin.updateUserById(userId, { ban_duration: '876000h' })
  if (action === 'reinstate') await admin.auth.admin.updateUserById(userId, { ban_duration: 'none' })
  revalidatePath(`/admin/users/${userId}`)
  revalidatePath('/admin/users')
  revalidatePath('/admin/reports')
  return { ok: true }
}

export async function grantPremiumAction(userId: string, days: number): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_grant_premium', { p_user: userId, p_days: days })
  if (error) return { ok: false, error: friendlyError(error) }
  revalidatePath(`/admin/users/${userId}`)
  return { ok: true }
}

export async function resolveReportAction(
  reportId: string,
  status: Exclude<ReportStatus, 'open'>,
  action: string,
  note?: string,
): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_resolve_report', {
    p_report_id: reportId,
    p_status: status,
    p_action: action,
    p_note: note,
  })
  if (error) return { ok: false, error: friendlyError(error) }
  revalidatePath('/admin/reports')
  revalidatePath('/admin')
  return { ok: true }
}

export async function updateConfigAction(config: {
  auto_approve_photos?: boolean
  show_demo_profiles?: boolean
  free_daily_likes?: number
  free_weekly_stars?: number
  plus_weekly_stars?: number
  select_weekly_stars?: number
  max_signups_per_minute?: number
}): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_update_config', { p_config: config })
  if (error) return { ok: false, error: friendlyError(error) }
  revalidatePath('/admin/settings')
  return { ok: true }
}

/** Records the decision, then deletes the selfie: only the outcome is kept. */
export async function reviewVerificationAction(id: string, approve: boolean, reason?: string): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_review_verification', {
    p_id: id,
    p_approve: approve,
    p_reason: reason,
  })
  if (error || !data) return { ok: false, error: friendlyError(error) }
  const { path } = data as { path: string | null }
  if (path) {
    const { error: removeError } = await createAdminClient().storage.from('verification').remove([path])
    if (removeError) console.error('[admin] selfie delete failed', removeError.message)
  }
  revalidatePath('/admin/verifications')
  return { ok: true }
}

export async function revokeVerificationAction(userId: string, reason: string): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_revoke_verification', { p_user: userId, p_reason: reason })
  if (error) return { ok: false, error: friendlyError(error) }
  revalidatePath(`/admin/users/${userId}`)
  return { ok: true }
}

export async function grantCreditsAction(userId: string, kind: 'star' | 'boost', amount: number): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_grant_credits', { p_user: userId, p_kind: kind, p_amount: amount })
  if (error) return { ok: false, error: friendlyError(error) }
  revalidatePath(`/admin/users/${userId}`)
  return { ok: true }
}
