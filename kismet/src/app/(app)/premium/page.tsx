import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { KismetLoader } from '@/components/brand/venn-mark'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getEntitlements } from '@/lib/data/app'
import { getPacks, getPlans } from '@/lib/server/billing'
import { PremiumView } from '@/components/premium/premium-view'
import { brand } from '@/config/brand'

export const metadata: Metadata = { title: brand.premiumName }

export default function PremiumPage(props: PageProps<'/premium'>) {
  return (
    <Reveal
      fallback={
        <div className="dark bg-ink-950 flex min-h-dvh items-center justify-center">
          <KismetLoader label="Loading plans" />
        </div>
      }
    >
      <PremiumLoader searchParams={props.searchParams} />
    </Reveal>
  )
}

async function PremiumLoader({ searchParams }: { searchParams: PageProps<'/premium'>['searchParams'] }) {
  await requireMember('/premium')
  const params = await searchParams
  const supabase = await createClient()
  const [entitlements, { plans, live }, { packs }] = await Promise.all([
    getEntitlements(supabase),
    getPlans(),
    getPacks(),
  ])
  const notice =
    params.switched === '1'
      ? 'Your membership was updated. New perks are live as soon as Stripe confirms, usually within seconds.'
      : params.canceled === '1'
        ? 'No charge made. Your free likes refill every day either way.'
        : params.error === 'checkout'
          ? "Checkout didn't start. Nothing was charged. Try again in a moment."
          : params.error === 'unavailable'
            ? 'Checkout is temporarily unavailable. Nothing was charged.'
            : params.error === 'plan'
              ? 'Pick a plan to continue.'
              : null
  return (
    <PremiumView
      plans={plans}
      packs={packs}
      live={live}
      entitlements={entitlements}
      notice={notice}
      initialTier={params.tier === 'select' ? 'select' : 'plus'}
    />
  )
}
