import 'server-only'
import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { isProduction } from '@/lib/env'
import { AGE_BLOCK_COOKIE, DOB_COOKIE } from '@/lib/cookies'

/**
 * Someone told us they are under 18 after signing in with Google. The database has already blocked
 * their email until their 18th birthday; here we delete the account outright and set a soft block.
 */
export async function closeUnderageAccount(userId: string) {
  const admin = createAdminClient()
  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) console.error('[underage] failed to delete user', userId, error.message)
  const store = await cookies()
  store.set(AGE_BLOCK_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 60 * 60 * 24,
    path: '/',
  })
  store.delete(DOB_COOKIE)
}
