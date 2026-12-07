import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { MatchesList } from '@/components/chat/matches-list'
import type { MatchListItem } from '@/lib/types'

export const metadata: Metadata = { title: 'Matches' }

export default function MatchesPage() {
  return (
    <Reveal fallback={<MatchesSkeleton />}>
      <MatchesLoader />
    </Reveal>
  )
}

async function MatchesLoader() {
  await requireMember('/matches')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_matches')
  if (error) throw error
  return <MatchesList initial={(data as unknown as MatchListItem[]) ?? []} />
}

function MatchesSkeleton() {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 lg:px-8 lg:pt-6">
      <h1 className="font-display text-4xl leading-none font-semibold">Matches</h1>
      <div className="mt-6 flex gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton size-20 rounded-3xl" />
        ))}
      </div>
      <div className="mt-6 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-16 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
