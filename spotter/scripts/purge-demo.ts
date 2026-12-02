/**
 * Deletes every demo profile (is_demo = true): storage objects, auth users (cascades to all their data),
 * and turns off app_config.show_demo_profiles. RUN THIS BEFORE LAUNCH against production.
 *
 *   npm run purge:demo -- --dry-run     # list what would be deleted
 *   npm run purge:demo                  # delete
 *
 * Uses NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY from the environment (--env-file).
 */
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../src/lib/supabase/database.types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
if (!url || !secret) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.')
  process.exit(1)
}
const dryRun = process.argv.includes('--dry-run')
const supabase = createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })

async function removeFolder(bucket: string, folder: string) {
  const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 })
  if (error || !data?.length) return 0
  const paths = data.map((f) => `${folder}/${f.name}`)
  if (!dryRun) await supabase.storage.from(bucket).remove(paths)
  return paths.length
}

async function main() {
  const { data: demo, error } = await supabase.from('profiles').select('id, display_name').eq('is_demo', true)
  if (error) throw error
  console.log(`${dryRun ? '[dry run] ' : ''}Found ${demo.length} demo profiles on ${new URL(url!).hostname}.`)
  let files = 0
  for (const profile of demo) {
    files += await removeFolder('photos', profile.id)
    files += await removeFolder('photo-review', profile.id)
    if (!dryRun) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(profile.id)
      if (deleteError)
        console.error(`  failed to delete ${profile.display_name} (${profile.id}): ${deleteError.message}`)
    }
    console.log(`  ${dryRun ? 'would delete' : 'deleted'} ${profile.display_name ?? profile.id}`)
  }
  if (!dryRun) {
    await supabase.from('app_config').update({ show_demo_profiles: false }).eq('id', 1)
    const { count } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_demo', true)
    console.log(
      `Removed ${demo.length} profiles and ${files} files. Remaining demo profiles: ${count ?? 0}. show_demo_profiles = false.`,
    )
  } else {
    console.log(`Would remove ${files} files.`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
