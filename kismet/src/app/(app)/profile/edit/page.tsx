import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getMyPhotos, getMyPrompts } from '@/lib/data/me'
import { EditProfile } from '@/components/me/edit-profile'

export const metadata: Metadata = { title: 'Edit profile' }

export default function EditProfilePage() {
  return (
    <Reveal
      fallback={
        <div className="mx-auto max-w-2xl p-4">
          <div className="skeleton h-10 w-1/2" />
          <div className="skeleton mt-6 h-72 rounded-3xl" />
          <div className="skeleton mt-5 h-72 rounded-3xl" />
        </div>
      }
    >
      <EditLoader />
    </Reveal>
  )
}

async function EditLoader() {
  const viewer = await requireMember('/profile/edit')
  const supabase = await createClient()
  const [catalog, photos, prompts] = await Promise.all([
    getCatalog(),
    getMyPhotos(supabase, viewer.id),
    getMyPrompts(supabase, viewer.id),
  ])
  const p = viewer.profile
  return (
    <EditProfile
      catalog={catalog}
      initial={{
        userId: viewer.id,
        name: p.display_name ?? '',
        heightCm: p.height_cm,
        jobTitle: p.job_title ?? '',
        identity: { gender: p.gender, genderIdentity: p.gender_identity ?? '', showMe: p.show_me },
        city: p.city_id && p.city_label ? { id: p.city_id, label: p.city_label } : null,
        photos,
        prompts: [0, 1, 2].map((i) => {
          const found = prompts.find((x) => x.position === i)
          return found ? { prompt_id: found.prompt_id, answer: found.answer } : null
        }),
        interests: p.interests,
        intentions: { looking_for: p.looking_for, kids: p.kids, drinking: p.drinking, smoking: p.smoking },
        unit: p.distance_unit === 'km' ? 'km' : 'mi',
      }}
    />
  )
}
