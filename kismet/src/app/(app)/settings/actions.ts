'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireViewer } from '@/lib/auth/viewer'
import { cancelSubscriptionsForUser } from '@/lib/server/billing'

async function removeFolder(admin: ReturnType<typeof createAdminClient>, bucket: string, folder: string) {
  const { data } = await admin.storage.from(bucket).list(folder, { limit: 1000 })
  if (data?.length) await admin.storage.from(bucket).remove(data.map((f) => `${folder}/${f.name}`))
}

/**
 * Permanently deletes the account: cancels any subscription, removes photos, verification selfies and chat images, then
 * deletes the auth user (which cascades to every row they own).
 */
export async function deleteAccountAction(confirmation: string): Promise<{ error: string } | void> {
  if (confirmation.trim().toUpperCase() !== 'DELETE') return { error: 'Type DELETE to confirm.' }
  const viewer = await requireViewer()
  const supabase = await createClient()
  const admin = createAdminClient()

  await cancelSubscriptionsForUser(viewer.id)

  const { data: matches } = await admin.from('matches').select('id').or(`user_a.eq.${viewer.id},user_b.eq.${viewer.id}`)
  await Promise.all([
    removeFolder(admin, 'photos', viewer.id),
    removeFolder(admin, 'photo-review', viewer.id),
    removeFolder(admin, 'verification', viewer.id),
    ...(matches ?? []).map((m) => removeFolder(admin, 'chat-media', m.id)),
  ])

  await supabase.auth.signOut()
  const { error } = await admin.auth.admin.deleteUser(viewer.id)
  if (error) return { error: 'We could not delete your account. Email support and we will do it by hand.' }
  redirect('/?deleted=1')
}
