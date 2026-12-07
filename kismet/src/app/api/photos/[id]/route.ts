import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getApiUser, jsonError } from '@/lib/server/api'
import { friendlyError } from '@/lib/errors'

export async function DELETE(_request: Request, ctx: RouteContext<'/api/photos/[id]'>) {
  const { id } = await ctx.params
  const auth = await getApiUser()
  if (!auth) return jsonError(401, 'not_authenticated')

  const { data, error } = await auth.supabase.rpc('delete_photo', { p_photo_id: id })
  if (error || !data) return jsonError(400, 'delete_failed', friendlyError(error))

  const result = data as { status: string; paths: string[] }
  const bucket = result.status === 'approved' ? 'photos' : 'photo-review'
  const { error: removeError } = await createAdminClient().storage.from(bucket).remove(result.paths)
  if (removeError) console.error('[photos] storage cleanup failed', removeError.message)

  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
