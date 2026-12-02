import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getEntitlements, getViewerSummary } from '@/lib/data/app'
import { LikesView } from '@/components/likes/likes-view'
import type { LikeItem } from '@/lib/types'

export const metadata: Metadata = { title: 'Likes you' }

export default function LikesPage() {
  return (
    <Suspense fallback={<LikesSkeleton />}>
      <LikesLoader />
    </Suspense>
  )
}

async function LikesLoader() {
  const viewer = await requireMember('/likes')
  const supabase = await createClient()
  const [likes, summary, catalog, entitlements] = await Promise.all([
    supabase.rpc('get_likes_received', { p_limit: 120 }),
    getViewerSummary(supabase, viewer),
    getCatalog(),
    getEntitlements(supabase),
  ])
  if (likes.error) throw likes.error
  const payload = likes.data as unknown as { premium: boolean; items: LikeItem[] }
  return (
    <LikesView
      initial={payload.items}
      premium={payload.premium}
      viewer={summary}
      interests={catalog.interests}
      styles={catalog.styles}
      firstMatch={!viewer.profile.first_match_seen_at}
      allowances={entitlements.allowances}
    />
  )
}

function LikesSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 lg:px-8 lg:pt-6">
      <h1 className="font-display text-4xl leading-none font-black uppercase">Likes you</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton aspect-[4/5] rounded-3xl" />
        ))}
      </div>
    </div>
  )
}
