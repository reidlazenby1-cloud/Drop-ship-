/**
 * Grants (or revokes) the admin role.
 *   npm run make-admin -- you@example.com
 *   npm run make-admin -- you@example.com --revoke
 * The person must have signed up first.
 */
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../src/lib/supabase/database.types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
const email = process.argv.slice(2).find((a) => a.includes('@'))
const revoke = process.argv.includes('--revoke')
if (!url || !secret || !email) {
  console.error(
    'Usage: npm run make-admin -- you@example.com [--revoke]  (needs NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY)',
  )
  process.exit(1)
}
const supabase = createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })

async function main() {
  let userId: string | null = null
  for (let page = 1; page < 500 && !userId; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    userId = data.users.find((u) => u.email?.toLowerCase() === email!.toLowerCase())?.id ?? null
    if (data.users.length < 1000) break
  }
  if (!userId) {
    console.error(`No user with email ${email}. Sign up first, then run this again.`)
    process.exit(1)
  }
  const { error } = await supabase
    .from('profiles')
    .update({ role: revoke ? 'user' : 'admin' })
    .eq('id', userId)
  if (error) throw error
  console.log(`${email} is ${revoke ? 'no longer an admin' : 'now an admin'}. Admin dashboard: /admin`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
