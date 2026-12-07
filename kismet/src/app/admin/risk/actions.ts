'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/viewer'
import { safetyError } from '@/lib/safety/errors'

export type RiskDecision = 'clear' | 'warn' | 'ban' | 'restrict'
type Result = { ok: true; notices?: number; released?: number } | { ok: false; error: string }

/**
 * Records a risk decision. The database writes the statement of reasons, releases or keeps held
 * messages, and on a fraud ban sends the notices; here a ban also locks the sign-in.
 */
export async function decideRiskAction(
  userId: string,
  action: RiskDecision,
  reason: string,
  note: string,
): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_risk_decide', {
    p_user: userId,
    p_action: action,
    p_reason: reason.trim() || undefined,
    p_note: note.trim() || undefined,
  })
  if (error) return { ok: false, error: safetyError(error) }
  if (action === 'ban') {
    await createAdminClient().auth.admin.updateUserById(userId, { ban_duration: '876000h' })
  }
  revalidatePath('/admin/risk')
  revalidatePath(`/admin/users/${userId}`)
  const result = (data ?? {}) as { notices?: number; released?: number }
  return { ok: true, notices: result.notices, released: result.released }
}
