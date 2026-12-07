'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Crown, Gem, Rocket, Star } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { formatMoney, type Plan } from '@/config/plans'
import { packLabel, type Pack, type PackKind } from '@/config/packs'
import { cn, formatCountdown } from '@/lib/utils'
import { track } from '@/lib/analytics/client'
import type { Allowances, MemberTier } from '@/lib/types'

export type PaywallReason = 'likes' | 'superlikes' | 'rewind' | 'boost' | 'filters' | 'likes-you' | 'picks' | 'select'

type Catalog = { plans: Plan[]; packs: Pack[]; live: boolean }

let catalogPromise: Promise<Catalog | null> | null = null
function loadCatalog() {
  catalogPromise ??= fetch('/api/billing/catalog')
    .then((r) => (r.ok ? (r.json() as Promise<Catalog>) : null))
    .catch(() => null)
  return catalogPromise
}

function copyFor(reason: PaywallReason, tier: MemberTier, a?: Allowances): { title: string; body: string } {
  switch (reason) {
    case 'likes':
      return {
        title: "You're out of likes for today",
        body: a
          ? `Free members get ${a.free_likes} likes a day, and they refill tomorrow. Or go unlimited.`
          : "You've used today's free likes. They refill tomorrow. Or go unlimited.",
      }
    case 'superlikes':
      return {
        title: 'Out of stars',
        body:
          tier === 'free'
            ? `Your free star refills every week. Top up now, or get ${a?.plus_stars ?? 5} every week with ${brand.premiumName}.`
            : tier === 'plus'
              ? `Your stars refill every week. Top up now, or get ${a?.select_stars ?? 10} a week with ${brand.selectName}.`
              : 'Your stars refill every week. Top up to keep going.',
      }
    case 'boost':
      return {
        title: 'Get seen first',
        body:
          tier === 'free'
            ? `A boost puts you at the front of the line nearby for 30 minutes. ${brand.premiumName} includes one a month.`
            : tier === 'plus'
              ? `Your monthly boost is used. Top up, or get one every week with ${brand.selectName}.`
              : 'Your weekly boost is used. Top up to go again now.',
      }
    case 'rewind':
      return { title: 'Swiped too fast?', body: `Rewind your last swipe with ${brand.premiumName}.` }
    case 'filters':
      return {
        title: 'Only see people on your page',
        body: 'Filter by kids, drinking, smoking and minimum match score.',
      }
    case 'likes-you':
      return {
        title: 'See who likes you',
        body: 'Skip the guessing. See everyone who liked you and match instantly.',
      }
    case 'picks':
      return tier === 'plus'
        ? {
            title: 'Unlock all ten picks',
            body: `${brand.selectName} gives you ten picks every day, and puts your likes first in line.`,
          }
        : {
            title: 'Unlock all of today’s picks',
            body: 'Your strongest Same Page matches, six every day instead of three. Plus everyone who already likes you.',
          }
    case 'select':
      return {
        title: 'Be seen first',
        body: `${brand.selectName} puts your likes at the front of their line, with ten picks and a boost every week.`,
      }
  }
}

export function plusPerks(a?: Allowances) {
  return [
    'See everyone who liked you',
    'Unlimited likes',
    `${a?.plus_stars ?? 5} stars a week`,
    'A boost every month',
    'Rewind and dealbreaker filters',
    '6 daily picks',
  ]
}

export function selectPerks(a?: Allowances) {
  return [
    'Everything in Plus',
    'Your likes are seen first',
    '10 daily picks',
    `${a?.select_stars ?? 10} stars a week`,
    'A boost every week',
  ]
}

/** Calm, confident upsell: what you get, what it costs, no countdown timers or guilt. */
export function PaywallSheet({
  open,
  reason,
  resetsAt,
  allowances,
  tier = 'free',
  onClose,
}: {
  open: boolean
  reason: PaywallReason | null
  resetsAt?: string | null
  allowances?: Allowances
  tier?: MemberTier
  onClose: () => void
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  useEffect(() => {
    if (open) void loadCatalog().then(setCatalog)
  }, [open])

  const r = reason ?? 'likes'
  useEffect(() => {
    if (open) track('paywall_view', { reason: r, tier })
  }, [open, r, tier])
  const copy = copyFor(r, tier, allowances)
  const packKind: PackKind | null = r === 'superlikes' ? 'star' : r === 'boost' ? 'boost' : null
  const upsellTier: 'plus' | 'select' | null =
    r === 'select' || (tier === 'plus' && (r === 'picks' || packKind)) ? 'select' : tier === 'free' ? 'plus' : null
  const perks = upsellTier === 'select' ? selectPerks(allowances) : plusPerks(allowances)
  const from = catalog?.plans
    .filter((p) => p.tier === upsellTier)
    .reduce<Plan | null>((best, p) => (!best || p.perMonthCents < best.perMonthCents ? p : best), null)
  const packs = packKind ? (catalog?.packs.filter((p) => p.kind === packKind) ?? []) : []
  const TierIcon = upsellTier === 'select' ? Gem : Crown

  return (
    <Sheet open={open} onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <SheetContent className="bg-ink-950 text-ink-50">
        <div className={cn('flex items-center gap-2', upsellTier === 'select' ? 'text-gold' : 'text-brand-400')}>
          {packKind === 'star' ? (
            <Star className="size-5 fill-current" />
          ) : packKind === 'boost' ? (
            <Rocket className="size-5" />
          ) : (
            <TierIcon className="size-5" />
          )}
          <span className="text-xs font-black tracking-[0.2em] uppercase">
            {packKind === 'star'
              ? 'Stars'
              : packKind === 'boost'
                ? 'Boosts'
                : upsellTier === 'select'
                  ? brand.selectName
                  : brand.premiumName}
          </span>
        </div>
        <SheetTitle className="mt-2 text-4xl">{copy.title}</SheetTitle>
        <SheetDescription className="text-ink-300">{copy.body}</SheetDescription>
        {resetsAt && (r === 'likes' || r === 'superlikes' || r === 'boost') ? (
          <p className="mt-3 inline-flex self-start rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
            {r === 'boost' ? 'Next included boost in' : 'Free refill in'} {formatCountdown(resetsAt)}
          </p>
        ) : null}

        {packKind ? (
          <div className="mt-5 grid grid-cols-3 gap-2" aria-label={packKind === 'star' ? 'Star packs' : 'Boost packs'}>
            {(packs.length ? packs : Array.from({ length: 3 }, () => null)).map((pack, i) =>
              pack ? (
                <form
                  key={pack.key}
                  action="/api/stripe/checkout"
                  method="post"
                  onSubmit={() => {
                    track('pack_click', { pack: pack.key, reason: r })
                    track('checkout_start', { pack: pack.key }, { now: true })
                  }}
                >
                  <input type="hidden" name="pack" value={pack.key} />
                  <button
                    type="submit"
                    disabled={!catalog?.live}
                    className={cn(
                      'relative flex w-full flex-col items-center rounded-2xl border-2 px-2 pt-4 pb-3 text-center transition hover:border-white/40 disabled:opacity-60',
                      pack.badge === 'Popular' ? 'border-brand-400 bg-brand-400/10' : 'border-white/12',
                    )}
                  >
                    {pack.badge ? (
                      <span className="bg-brand-400 text-ink-950 absolute -top-2 rounded-full px-2 text-[9px] font-black tracking-wider uppercase">
                        {pack.badge}
                      </span>
                    ) : null}
                    <span className="font-display text-3xl leading-none font-semibold">{pack.quantity}</span>
                    <span className="text-ink-300 text-xs font-bold">
                      {packLabel(pack.kind, pack.quantity).replace(/^\d+ /, '')}
                    </span>
                    <span className="mt-2 text-sm font-extrabold">{formatMoney(pack.amountCents, pack.currency)}</span>
                    <span className="text-ink-400 text-[10px] font-semibold">
                      {formatMoney(pack.eachCents, pack.currency)} each
                    </span>
                  </button>
                </form>
              ) : (
                <div key={i} className="h-[7.5rem] animate-pulse rounded-2xl bg-white/5" />
              ),
            )}
          </div>
        ) : null}

        {upsellTier ? (
          <>
            {packKind ? (
              <p className="text-ink-400 mt-6 text-xs font-black tracking-widest uppercase">Or get more every week</p>
            ) : null}
            <ul className={cn('grid gap-2.5', packKind ? 'mt-3' : 'mt-5')}>
              {(packKind ? perks.slice(0, 3) : perks).map((perk) => (
                <li key={perk} className="flex items-center gap-3 text-[15px] font-semibold">
                  <span
                    className={cn(
                      'text-ink-950 flex size-6 items-center justify-center rounded-full',
                      upsellTier === 'select' ? 'bg-gold' : 'bg-brand-400',
                    )}
                  >
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
            <Button
              size={packKind ? 'lg' : 'xl'}
              variant={packKind ? 'outline' : 'primary'}
              className="mt-6 w-full"
              asChild
            >
              <Link
                href={`/premium?tier=${upsellTier}&from=${r}`}
                onClick={() => track('paywall_cta', { reason: r, upsell: upsellTier })}
              >
                {upsellTier === 'select' ? `See ${brand.selectName}` : 'See plans'}
                {from ? ` · from ${formatMoney(from.perMonthCents, from.currency)}/mo` : ''}
              </Link>
            </Button>
          </>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="text-ink-400 hover:text-ink-100 mt-3 w-full py-2 text-sm font-semibold"
        >
          Not now
        </button>
      </SheetContent>
    </Sheet>
  )
}
