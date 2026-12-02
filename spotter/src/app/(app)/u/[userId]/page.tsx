import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getEntitlements, getViewerSummary } from '@/lib/data/app'
import { ProfilePageView } from '@/components/cards/profile-page-view'
import { Button } from '@/components/ui/button'
import type { ProfileCard } from '@/lib/types'

export const metadata: Metadata = { title: 'Profile', robots: { index: false } }

export default function UserProfilePage(props: PageProps<'/u/[userId]'>) {
  return (
    <Suspense fallback={<div className="skeleton m-4 h-[80dvh] rounded-[2rem]" />}>
      <ProfileLoader params={props.params} />
    </Suspense>
  )
}

async function ProfileLoader({ params }: { params: PageProps<'/u/[userId]'>['params'] }) {
  const { userId } = await params
  const viewer = await requireMember(`/u/${userId}`)
  const supabase = await createClient()
  const [profile, summary, catalog, entitlements] = await Promise.all([
    supabase.rpc('get_profile', { p_user: userId }),
    getViewerSummary(supabase, viewer),
    getCatalog(),
    getEntitlements(supabase),
  ])
  const card = profile.data as unknown as ProfileCard | null
  if (!card) {
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-5xl font-black uppercase">Off the floor</h1>
        <p className="text-muted-foreground mt-3">
          This profile isn&apos;t available anymore. They may have paused, left, or blocked.
        </p>
        <Button asChild className="mt-6">
          <Link href="/discover">Back to Discover</Link>
        </Button>
      </div>
    )
  }
  return (
    <ProfilePageView
      card={card}
      viewer={summary}
      interests={catalog.interests}
      styles={catalog.styles}
      superlikesLeft={entitlements.superlikes_left}
      allowances={entitlements.allowances}
      firstMatch={!viewer.profile.first_match_seen_at}
    />
  )
}
