import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Crown } from 'lucide-react'
import { requireMember } from '@/lib/auth/viewer'
import { getStripe, syncSubscription } from '@/lib/server/billing'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'

export const metadata: Metadata = { title: `Welcome to ${brand.premiumName}`, robots: { index: false } }

export default function PremiumSuccessPage(props: PageProps<'/premium/success'>) {
  return (
    <div className="grain bg-ink-950 text-ink-50 relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div
        aria-hidden
        className="bg-brand-400/20 pointer-events-none absolute top-1/3 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
      />
      <Suspense fallback={<p className="text-ink-300 relative">Setting up your membership…</p>}>
        <Confirm searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

/** Syncs the subscription straight from Checkout so perks unlock instantly, even before the webhook lands. */
async function Confirm({ searchParams }: { searchParams: PageProps<'/premium/success'>['searchParams'] }) {
  const viewer = await requireMember('/premium')
  const params = await searchParams
  const sessionId = typeof params.session_id === 'string' ? params.session_id : null
  let confirmed = false
  const client = getStripe()
  if (client && sessionId) {
    try {
      const session = await client.checkout.sessions.retrieve(sessionId, { expand: ['subscription'] })
      if (
        session.client_reference_id === viewer.id &&
        session.subscription &&
        typeof session.subscription !== 'string'
      ) {
        await syncSubscription(session.subscription)
        confirmed = true
      }
    } catch (error) {
      console.error('[billing] success sync failed', error)
    }
  }
  return (
    <div className="relative">
      <Crown className="text-brand-400 mx-auto size-14" />
      <h1 className="font-display mt-5 text-5xl leading-[1.02] font-semibold">
        Welcome to <span className="text-brand-400">{brand.premiumName}.</span>
      </h1>
      <p className="text-ink-300 mx-auto mt-4 max-w-sm text-lg">
        {confirmed
          ? 'Unlimited likes, a weekly boost, rewind and dealbreaker filters are live. Go see who already likes you.'
          : "Payment received. Your perks unlock in a few seconds. If they don't, refresh."}
      </p>
      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button size="lg" asChild>
          <Link href="/likes">See who likes you</Link>
        </Button>
        <Button size="lg" variant="ghost" asChild className="text-ink-100 hover:bg-white/10">
          <Link href="/discover">Back to Discover</Link>
        </Button>
      </div>
    </div>
  )
}
