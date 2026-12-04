import { createClient } from '@supabase/supabase-js'
import { existsSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import type { Database } from '../src/lib/supabase/database.types'

const envFile = path.join(__dirname, '..', '.env.local')
if (existsSync(envFile)) process.loadEnvFile(envFile)

export const admin = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

type Gender = Database['public']['Enums']['gender']

/** Creates a fully onboarded member directly (fast setup for tests that aren't about onboarding). */
export async function createMember(opts: {
  email: string
  name: string
  gender: Gender
  showMe: Gender[]
  cityId?: number
  birthdate?: string
}) {
  const { data, error } = await admin.auth.admin.createUser({
    email: opts.email,
    email_confirm: true,
    user_metadata: { birthdate: opts.birthdate ?? '1994-06-15' },
  })
  if (error || !data.user) throw error
  const id = data.user.id
  const { error: profileError } = await admin
    .from('profiles')
    .update({
      display_name: opts.name,
      gender: opts.gender,
      show_me: opts.showMe,
      city_id: opts.cityId ?? 4671654,
      interests: ['coffee', 'dogs', 'tacos', 'hiking'],
      looking_for: 'long_term',
      kids: 'open',
      drinking: 'sometimes',
      smoking: 'never',
      status: 'active',
      onboarded_at: new Date().toISOString(),
      guidelines_accepted_at: new Date().toISOString(),
      pref_age_min: 18,
      pref_age_max: 60,
      pref_distance_km: 150,
    })
    .eq('id', id)
  if (profileError) throw profileError
  await admin.from('profile_prompts').insert([
    { user_id: id, position: 0, prompt_id: 'karaoke_song', answer: 'Dancing Queen, with feeling' },
    { user_id: id, position: 1, prompt_id: 'typical_sunday', answer: 'Farmers market, then tacos' },
    { user_id: id, position: 2, prompt_id: 'first_date', answer: 'Coffee that turns into a long walk' },
  ])
  const svg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><rect width="1080" height="1350" fill="#e11d52"/><text x="540" y="700" font-size="400" text-anchor="middle" fill="#fff" font-family="sans-serif">${opts.name[0]}</text></svg>`,
  )
  const full = await sharp(svg).jpeg().toBuffer()
  const photoId = randomUUID()
  const p = `${id}/${photoId}.jpg`
  const t = `${id}/${photoId}_t.jpg`
  await admin.storage.from('photos').upload(p, full, { contentType: 'image/jpeg' })
  await admin.storage.from('photos').upload(t, full, { contentType: 'image/jpeg' })
  await admin.rpc('register_photo', {
    p_user: id,
    p_path: p,
    p_thumb_path: t,
    p_blur: 'data:,',
    p_width: 1080,
    p_height: 1350,
    p_force_status: 'approved',
  })
  return id
}

export async function demoIds(gender: Gender, wantsGender: Gender, limit = 3) {
  const { data } = await admin
    .from('profiles')
    .select('id')
    .eq('is_demo', true)
    .eq('gender', gender)
    .contains('show_me', [wantsGender])
    .limit(limit)
  return (data ?? []).map((d) => d.id)
}
