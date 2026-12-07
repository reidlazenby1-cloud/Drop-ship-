import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireViewer } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getEntitlements, getViewerSummary } from '@/lib/data/app'
import { getPlans } from '@/lib/server/billing'
import { KismetLoader } from '@/components/brand/venn-mark'
import { WelcomeFlow, type WelcomePlans } from '@/components/onboarding/welcome-flow'
import type { Plan } from '@/config/plans'
import type { DailyPicks } from '@/lib/types'
import type { VerificationState } from '@/lib/verification'

export const metadata: Metadata = { title: 'Welcome', robots: { index: false } }

/**
 * The payoff after the profile is complete: the Same Page reveal with today's real picks, then an optional
 * look at Plus and Select, then the verification nudge, then the app. Each part degrades on its own: no
 * picks means a friendly empty state, no prices means no prices, and nothing here can block getting in.
 */
export default function WelcomePage(props: PageProps<'/onboarding/welcome'>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <KismetLoader label="Finding your first picks" />
        </div>
      }
    >
      <WelcomeLoader searchParams={props.searchParams} />
    </Suspense>
  )
}

function cheapest(plans: Plan[], tier: Plan['tier']): Plan | null {
  return plans
    .filter((p) => p.tier === tier)
    .reduce<Plan | null>((best, p) => (!best || p.perMonthCents < best.perMonthCents ? p : best), null)
}

async function WelcomeLoader({ searchParams }: { searchParams: PageProps<'/onboarding/welcome'>['searchParams'] }) {
  const viewer = await requireViewer('/onboarding/welcome')
  const { status } = viewer.profile
  if (status === 'onboarding') redirect('/onboarding')
  if (status === 'banned' || status === 'suspended') redirect('/account-status')

  const supabase = await createClient()
  const [params, picks, entitlements, summary, catalog, plans, verification, approved] = await Promise.all([
    searchParams,
    supabase.rpc('get_daily_picks').then(({ data, error }) => {
      if (error) console.error('[welcome] picks unavailable:', error.message)
      return error ? null : (data as unknown as DailyPicks)
    }),
    getEntitlements(supabase).catch(() => null),
    getViewerSummary(supabase, viewer),
    getCatalog(),
    getPlans(),
    supabase.rpc('get_verification').then(({ data }) => (data as unknown as VerificationState | null)?.status ?? null),
    supabase
      .from('photos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', viewer.id)
      .eq('status', 'approved')
      .then(({ count }) => count ?? 0),
  ])

  const tierPlans: WelcomePlans = { plus: cheapest(plans.plans, 'plus'), select: cheapest(plans.plans, 'select') }

  return (
    <WelcomeFlow
      firstName={viewer.profile.display_name ?? ''}
      picks={picks}
      viewer={summary}
      interests={catalog.interests}
      tier={entitlements?.tier ?? null}
      allowances={entitlements?.allowances ?? null}
      plans={tierPlans}
      verification={verification}
      hasApprovedPhoto={approved > 0}
      urlStep={typeof params.step === 'string' ? params.step : null}
    />
  )
}
