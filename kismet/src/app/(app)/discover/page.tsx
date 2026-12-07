import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getEntitlements, getViewerSummary } from '@/lib/data/app'
import { DiscoverView } from '@/components/discover/discover-view'
import type { ProfileCard } from '@/lib/types'
import { loadingLines } from '@/config/brand'

export const metadata: Metadata = { title: 'Discover' }

export default function DiscoverPage() {
  return (
    <Reveal fallback={<DeckSkeleton />}>
      <DiscoverLoader />
    </Reveal>
  )
}

async function DiscoverLoader() {
  const viewer = await requireMember('/discover')
  const supabase = await createClient()
  const [deck, entitlements, summary, catalog, approved] = await Promise.all([
    supabase.rpc('discover_profiles', { p_limit: 20 }),
    getEntitlements(supabase),
    getViewerSummary(supabase, viewer),
    getCatalog(),
    supabase
      .from('photos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', viewer.id)
      .eq('status', 'approved'),
  ])
  if (deck.error) throw deck.error
  const p = viewer.profile
  return (
    <DiscoverView
      initialDeck={(deck.data as unknown as ProfileCard[]) ?? []}
      viewer={summary}
      entitlements={entitlements}
      prefs={{
        pref_age_min: p.pref_age_min,
        pref_age_max: p.pref_age_max,
        pref_distance_km: p.pref_distance_km,
        pref_goals: p.pref_goals,
        pref_interests: p.pref_interests,
        pref_kids: p.pref_kids,
        pref_drinking: p.pref_drinking,
        pref_smoking: p.pref_smoking,
        pref_min_match: p.pref_min_match,
        pref_verified_only: p.pref_verified_only,
      }}
      interests={catalog.interests}
      firstMatch={!p.first_match_seen_at}
      approvedPhotos={approved.count ?? 0}
      paused={p.status === 'paused'}
    />
  )
}

function DeckSkeleton() {
  return (
    <div className="flex h-[calc(100dvh-4.5rem)] flex-col lg:h-dvh">
      <div className="flex items-center justify-between px-4 pt-4 lg:px-8 lg:pt-6">
        <div className="font-display text-3xl font-semibold">Discover</div>
      </div>
      <div className="mx-auto mt-3 w-full max-w-[28rem] flex-1 px-3 pb-3">
        <div className="skeleton flex size-full items-end rounded-[2rem] p-6">
          <span className="text-muted-foreground text-sm font-bold">{loadingLines[0]}</span>
        </div>
      </div>
      <div className="h-28" />
    </div>
  )
}
