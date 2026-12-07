import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getEntitlements, getViewerSummary } from '@/lib/data/app'
import { TodayView } from '@/components/today/today-view'
import type { DailyPicks } from '@/lib/types'

export const metadata: Metadata = { title: 'Today' }

export default function TodayPage() {
  return (
    <Reveal fallback={<TodaySkeleton />}>
      <TodayLoader />
    </Reveal>
  )
}

async function TodayLoader() {
  const viewer = await requireMember('/today')
  const supabase = await createClient()
  const [picks, entitlements, summary, catalog] = await Promise.all([
    supabase.rpc('get_daily_picks'),
    getEntitlements(supabase),
    getViewerSummary(supabase, viewer),
    getCatalog(),
  ])
  if (picks.error) throw picks.error
  return (
    <TodayView
      initial={picks.data as unknown as DailyPicks}
      viewer={summary}
      entitlements={entitlements}
      interests={catalog.interests}
      firstMatch={!viewer.profile.first_match_seen_at}
      firstName={viewer.profile.display_name}
    />
  )
}

function TodaySkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-6 lg:px-8">
      <div className="skeleton h-4 w-40 rounded-full" />
      <div className="skeleton mt-3 h-12 w-72 rounded-2xl" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton aspect-[4/5] rounded-[2rem]" />
        ))}
      </div>
    </div>
  )
}
