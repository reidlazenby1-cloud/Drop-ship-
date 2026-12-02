import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { homePathFor, requireViewer } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getMyPhotos, getMyPrompts } from '@/lib/data/me'
import { OnboardingFlow, type OnboardingInitial } from './onboarding-flow'
import { Logo } from '@/components/brand/logo'

export const metadata: Metadata = { title: 'Build your profile', robots: { index: false } }

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <OnboardingLoader />
    </Suspense>
  )
}

async function OnboardingLoader() {
  const viewer = await requireViewer('/onboarding')
  if (viewer.profile.status !== 'onboarding') redirect(homePathFor(viewer.profile))
  const supabase = await createClient()
  const [catalog, photos, prompts] = await Promise.all([
    getCatalog(),
    getMyPhotos(supabase, viewer.id),
    getMyPrompts(supabase, viewer.id),
  ])
  const p = viewer.profile
  const initial: OnboardingInitial = {
    name: p.display_name ?? '',
    birthdate: p.birthdate,
    identity: { gender: p.gender, genderIdentity: p.gender_identity ?? '', showMe: p.show_me },
    city: p.city_id && p.city_label ? { id: p.city_id, label: p.city_label } : null,
    photos,
    prompts: [0, 1, 2].map((i) => {
      const found = prompts.find((x) => x.position === i)
      return found ? { prompt_id: found.prompt_id, answer: found.answer } : null
    }),
    interests: p.interests,
    heightCm: p.height_cm,
    jobTitle: p.job_title ?? '',
    training: {
      split: p.split.length === 7 ? p.split : ['rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'],
      window: p.train_window,
      styles: p.train_styles,
      level: p.train_level,
    },
  }
  return <OnboardingFlow initial={initial} catalog={catalog} />
}

function OnboardingSkeleton() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pt-5">
      <Logo />
      <div className="skeleton mt-6 h-1.5 w-full" />
      <div className="skeleton mt-10 h-14 w-3/4" />
      <div className="skeleton mt-4 h-5 w-full" />
      <div className="skeleton mt-10 h-40 w-full" />
    </div>
  )
}
