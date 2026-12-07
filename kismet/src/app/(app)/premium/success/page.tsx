import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Crown, Gem, Rocket, Star } from 'lucide-react'
import { requireMember } from '@/lib/auth/viewer'
import { getStripe, grantPackFromSession, syncSubscription } from '@/lib/server/billing'
import { Button } from '@/components/ui/button'
import { KismetLoader } from '@/components/brand/venn-mark'
import { brand } from '@/config/brand'
import { tierOfPlan } from '@/config/plans'
import { isPackKey, packLabel, PACK_DEFAULTS } from '@/config/packs'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Thank you', robots: { index: false } }

export default function PremiumSuccessPage(props: PageProps<'/premium/success'>) {
  return (
    <div className="grain bg-ink-950 text-ink-50 relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <Suspense fallback={<KismetLoader label="Setting things up" className="dark" />}>
        <Confirm searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

type Outcome =
  | { kind: 'subscription'; tier: 'plus' | 'select'; confirmed: boolean }
  | { kind: 'pack'; pack: keyof typeof PACK_DEFAULTS; confirmed: boolean }

/**
 * Confirms straight from Checkout so perks unlock instantly, even before the webhook lands. Pack
 * grants are keyed on the Checkout session, so this and the webhook never double-credit.
 */
async function Confirm({ searchParams }: { searchParams: PageProps<'/premium/success'>['searchParams'] }) {
  const viewer = await requireMember('/premium')
  const params = await searchParams
  const sessionId = typeof params.session_id === 'string' ? params.session_id : null
  let outcome: Outcome = { kind: 'subscription', tier: 'plus', confirmed: false }
  const client = getStripe()
  if (client && sessionId) {
    try {
      const session = await client.checkout.sessions.retrieve(sessionId, { expand: ['subscription'] })
      if (session.client_reference_id === viewer.id) {
        if (session.mode === 'payment' && isPackKey(session.metadata?.pack)) {
          const granted = await grantPackFromSession(session)
          outcome = { kind: 'pack', pack: session.metadata.pack, confirmed: Boolean(granted) }
        } else if (session.subscription && typeof session.subscription !== 'string') {
          await syncSubscription(session.subscription)
          const plan = session.subscription.metadata?.plan ?? session.metadata?.plan
          outcome = { kind: 'subscription', tier: tierOfPlan(plan) ?? 'plus', confirmed: true }
        }
      }
    } catch (error) {
      console.error('[billing] success sync failed', error)
    }
  }

  if (outcome.kind === 'pack') {
    const { kind, quantity } = PACK_DEFAULTS[outcome.pack]
    const Icon = kind === 'star' ? Star : Rocket
    return (
      <div className="relative">
        <Glow gold={kind === 'star'} />
        <Icon
          className={cn('relative mx-auto size-14', kind === 'star' ? 'text-gold fill-current' : 'text-brand-400')}
        />
        <h1 className="font-display relative mt-5 text-5xl leading-[1.02] font-semibold">
          {packLabel(kind, quantity)} <span className={kind === 'star' ? 'text-gold' : 'text-brand-400'}>added.</span>
        </h1>
        <p className="text-ink-300 relative mx-auto mt-4 max-w-sm text-lg">
          {outcome.confirmed
            ? kind === 'star'
              ? 'They never expire. Your weekly stars are used first, then these.'
              : 'They never expire. Use one whenever you want to be seen first nearby.'
            : 'Payment received. They land in your account in a few seconds.'}
        </p>
        <div className="relative mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button size="lg" asChild>
            <Link href="/discover">{kind === 'star' ? 'Back to Discover' : 'Boost now'}</Link>
          </Button>
          <Button size="lg" variant="ghost" asChild className="text-ink-100 hover:bg-white/10">
            <Link href="/today">Today&apos;s picks</Link>
          </Button>
        </div>
      </div>
    )
  }

  const select = outcome.tier === 'select'
  const name = select ? brand.selectName : brand.premiumName
  return (
    <div className="relative">
      <Glow gold={select} />
      {select ? (
        <Gem className="text-gold relative mx-auto size-14" />
      ) : (
        <Crown className="text-brand-400 relative mx-auto size-14" />
      )}
      <h1 className="font-display relative mt-5 text-5xl leading-[1.02] font-semibold">
        Welcome to <span className={select ? 'text-gold' : 'text-brand-400'}>{name}.</span>
      </h1>
      <p className="text-ink-300 relative mx-auto mt-4 max-w-sm text-lg">
        {!outcome.confirmed
          ? "Payment received. Your perks unlock in a few seconds. If they don't, refresh."
          : select
            ? 'Your likes now go to the front of the line, with ten picks a day and a boost every week.'
            : 'Unlimited likes, weekly stars, a monthly boost, rewind and dealbreaker filters are live.'}
      </p>
      <div className="relative mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button size="lg" asChild>
          <Link href="/likes">See who likes you</Link>
        </Button>
        <Button size="lg" variant="ghost" asChild className="text-ink-100 hover:bg-white/10">
          <Link href="/today">Today&apos;s picks</Link>
        </Button>
      </div>
    </div>
  )
}

function Glow({ gold }: { gold: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl',
        gold ? 'bg-gold/15' : 'bg-brand-400/20',
      )}
    />
  )
}
