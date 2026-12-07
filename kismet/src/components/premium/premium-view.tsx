'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Crown,
  Eye,
  Gem,
  Infinity as InfinityIcon,
  Lock,
  Minus,
  Rocket,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { formatMoney, tierOfPlan, type Plan, type Tier } from '@/config/plans'
import { type Pack } from '@/config/packs'
import type { Allowances, Entitlements } from '@/lib/types'
import { cn } from '@/lib/utils'
import { springs } from '@/lib/motion'
import { track } from '@/lib/analytics/client'
import { isPaywallReason } from '@/lib/analytics/constants'

function perksFor(tier: Tier, a: Allowances) {
  if (tier === 'select') {
    return [
      { icon: Zap, title: 'Your likes are seen first', body: 'Top of their Likes list and higher in their deck.' },
      { icon: Sparkles, title: '10 daily picks', body: 'Your strongest Same Page matches, ten every morning.' },
      { icon: Rocket, title: 'A boost every week', body: '30 minutes at the front of the line, every week.' },
      {
        icon: Star,
        title: `${a.select_stars} stars a week`,
        body: 'Stars put you first in their likes, with your note.',
      },
      { icon: Eye, title: 'Everything in Plus', body: 'See who likes you, unlimited likes, rewind, filters.' },
    ]
  }
  return [
    {
      icon: Eye,
      title: 'See who likes you',
      body: 'Everyone who liked you, in one place. Like them back and it’s an instant match.',
    },
    {
      icon: InfinityIcon,
      title: 'Unlimited likes',
      body: `No daily cap (free is ${a.free_likes}). Swipe your whole city if you want.`,
    },
    { icon: Star, title: `${a.plus_stars} stars a week`, body: 'Stars put you first in their likes, with your note.' },
    { icon: Rocket, title: 'A boost every month', body: '30 minutes at the front of the line in your area.' },
    { icon: RotateCcw, title: 'Rewind', body: 'Passed on someone by accident? Take it back.' },
    {
      icon: SlidersHorizontal,
      title: 'Dealbreaker filters',
      body: 'Filter by kids, drinking, smoking and minimum match score.',
    },
  ]
}

function compareRows(
  a: Allowances,
): { label: string; free: string | boolean; plus: string | boolean; select: string | boolean }[] {
  return [
    { label: 'Same Page scores and reasons', free: true, plus: true, select: true },
    { label: 'Verification and every safety tool', free: true, plus: true, select: true },
    { label: 'Daily picks', free: '3', plus: '6', select: '10' },
    { label: 'Likes', free: `${a.free_likes} a day`, plus: 'Unlimited', select: 'Unlimited' },
    {
      label: 'Stars',
      free: `${a.free_stars} a week`,
      plus: `${a.plus_stars} a week`,
      select: `${a.select_stars} a week`,
    },
    { label: 'See who likes you', free: false, plus: true, select: true },
    { label: 'Boosts', free: false, plus: 'Monthly', select: 'Weekly' },
    { label: 'Rewind and dealbreaker filters', free: false, plus: true, select: true },
    { label: 'Your likes seen first', free: false, plus: false, select: true },
  ]
}

function billingLine(p: Plan) {
  if (p.interval === 'month' && p.intervalCount === 1) return 'Billed monthly'
  const period =
    p.intervalCount === 1 ? p.interval : `${p.intervalCount} ${p.interval}${p.intervalCount > 1 ? 's' : ''}`
  return `${formatMoney(p.amountCents, p.currency)} every ${period}`
}

/** Same output on server and client (no hydration drift across time zones). */
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export function PremiumView({
  plans,
  packs,
  live,
  entitlements,
  notice,
  initialTier,
}: {
  plans: Plan[]
  packs: Pack[]
  live: boolean
  entitlements: Entitlements
  notice: string | null
  initialTier: Tier
}) {
  const current = entitlements.tier
  const sub = entitlements.subscription
  const [tier, setTier] = useState<Tier>(current === 'plus' ? 'select' : initialTier)
  const months = (p: Plan) => (p.interval === 'year' ? 12 : 1) * p.intervalCount
  const tierPlans = plans.filter((p) => p.tier === tier).sort((a, b) => months(a) - months(b))
  const defaultKey = (t: Tier) =>
    plans.find((p) => p.tier === t && p.featured && p.badge === 'Most popular')?.key ??
    plans.find((p) => p.tier === t)?.key
  const [selected, setSelected] = useState(() => defaultKey(tier))
  const [allPlans, setAllPlans] = useState(false)
  const plan = tierPlans.find((p) => p.key === selected) ?? tierPlans[0]
  const visible = tierPlans.filter((p) => p.featured || allPlans || p.key === selected)
  const hidden = tierPlans.length - tierPlans.filter((p) => p.featured).length
  const perks = perksFor(tier, entitlements.allowances)
  const isSelect = tier === 'select'
  const currentTier = tierOfPlan(sub?.plan)

  // A paywall view for direct visits. Arriving from the paywall sheet (?from=<reason>), the sheet
  // already logged the view, so purchases stay credited to the reason that opened it.
  const viewLogged = useRef(false)
  useEffect(() => {
    if (viewLogged.current) return
    viewLogged.current = true
    if (!isPaywallReason(new URLSearchParams(window.location.search).get('from'))) {
      track('paywall_view', { reason: 'premium', tier: current })
    }
  }, [current])

  const switchTier = (t: Tier) => {
    setTier(t)
    setSelected(defaultKey(t))
    setAllPlans(false)
  }

  // Free members choose between tiers; Plus members are offered Select (unless a payment is failing);
  // Select members manage their membership.
  const showPicker = current === 'free' || (current === 'plus' && sub?.status !== 'past_due')

  return (
    <div className="grain bg-ink-950 text-ink-50 relative min-h-dvh overflow-hidden">
      <motion.div
        aria-hidden
        animate={{ backgroundColor: isSelect ? 'rgb(245 183 10 / 0.12)' : 'rgb(251 113 144 / 0.15)' }}
        className="pointer-events-none absolute -top-40 left-1/2 size-[44rem] -translate-x-1/2 rounded-full blur-3xl"
      />
      <div className="relative mx-auto w-full max-w-5xl px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-16 lg:pt-10">
        <Link
          href="/discover"
          className="text-ink-400 hover:text-ink-100 inline-flex items-center gap-1 text-sm font-bold"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>

        <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[1.1fr_1fr] lg:gap-x-12 lg:gap-y-10">
          <header className="lg:col-start-1 lg:row-start-1">
            <p
              className={cn(
                'flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] uppercase',
                isSelect ? 'text-gold' : 'text-brand-300',
              )}
            >
              {isSelect ? <Gem className="size-4" /> : <Crown className="size-4" />}{' '}
              {isSelect ? brand.selectName : brand.premiumName}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tier}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="font-display mt-4 text-[3rem] leading-[1.02] font-semibold sm:text-[4.25rem]">
                  {isSelect ? (
                    <>
                      Be the first
                      <br />
                      <span className="text-gold">they see.</span>
                    </>
                  ) : (
                    <>
                      Stop guessing.
                      <br />
                      <span className="text-brand-400">Start matching.</span>
                    </>
                  )}
                </h1>
                <p className="text-ink-300 mt-4 max-w-md sm:text-lg">
                  {isSelect
                    ? `Everything in ${brand.premiumName}, with your likes at the front of the line and more chances every week.`
                    : `Everything in ${brand.name}, with the limits off. For people who are serious about meeting someone.`}
                </p>
              </motion.div>
            </AnimatePresence>
          </header>

          <section
            aria-label={current === 'free' ? 'Plans' : 'Your membership'}
            className={cn(
              'rounded-[2rem] border bg-white/[0.04] p-5 backdrop-blur transition-colors sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start',
              isSelect ? 'border-gold/25' : 'border-white/10',
            )}
          >
            {current !== 'free' ? (
              <MembershipStatus entitlements={entitlements} currentTier={currentTier ?? current} />
            ) : null}

            {showPicker ? (
              <form
                action="/api/stripe/checkout"
                method="post"
                className={cn(current !== 'free' && 'mt-6')}
                onSubmit={() => (plan ? track('checkout_start', { plan: plan.key }, { now: true }) : undefined)}
              >
                {current === 'free' ? (
                  <div
                    role="radiogroup"
                    aria-label="Membership"
                    className="grid grid-cols-2 rounded-full bg-white/8 p-1"
                  >
                    {(['plus', 'select'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={tier === t}
                        onClick={() => switchTier(t)}
                        className="relative rounded-full py-2.5 text-sm font-extrabold"
                      >
                        {tier === t ? (
                          <motion.span
                            layoutId="tier-pill"
                            className={cn('absolute inset-0 rounded-full', t === 'select' ? 'bg-gold' : 'bg-brand-400')}
                            transition={springs.snappy}
                          />
                        ) : null}
                        <span className={cn('relative', tier === t ? 'text-ink-950' : 'text-ink-200')}>
                          {t === 'select' ? 'Select' : 'Plus'}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-gold flex items-center gap-2 text-sm font-black tracking-widest uppercase">
                    <Gem className="size-4" /> Upgrade to {brand.selectName}
                  </p>
                )}

                <fieldset className="mt-5 min-w-0">
                  <legend className="sr-only">Pick your plan</legend>
                  <div className="grid gap-3">
                    {visible.map((p) => (
                      <PlanOption
                        key={p.key}
                        plan={p}
                        active={p.key === plan?.key}
                        onSelect={() => {
                          setSelected(p.key)
                          track('plan_selected', { plan: p.key })
                        }}
                      />
                    ))}
                  </div>
                  {hidden > 0 && !allPlans ? (
                    <button
                      type="button"
                      onClick={() => setAllPlans(true)}
                      className="text-ink-300 hover:text-ink-50 mx-auto mt-3 flex items-center gap-1 text-sm font-bold"
                    >
                      All plans <ChevronDown className="size-4" />
                    </button>
                  ) : null}
                </fieldset>
                {notice ? <p className="text-ink-200 mt-4 rounded-2xl bg-white/8 p-3 text-sm">{notice}</p> : null}
                {!live ? (
                  <p className="border-gold/40 bg-gold/10 text-ink-100 mt-4 rounded-2xl border p-3 text-sm">
                    Checkout isn&apos;t connected yet. Add your Stripe keys and run{' '}
                    <code className="font-mono">npm run stripe:setup</code>.
                  </p>
                ) : null}
                <Button
                  type="submit"
                  size="xl"
                  className={cn('mt-5 w-full', isSelect && 'bg-gold text-ink-950 hover:bg-gold/90')}
                  disabled={!live || !plan?.priceId}
                >
                  {current === 'plus' ? 'Upgrade' : `Get ${isSelect ? 'Select' : 'Plus'}`}
                  {plan ? ` · ${formatMoney(plan.amountCents, plan.currency)}` : ''}
                </Button>
                <p className="text-ink-400 mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold">
                  <Lock className="size-3.5" /> Secure checkout by Stripe · Cancel anytime
                </p>
                <p className="text-ink-400 mt-2 text-center text-xs leading-relaxed">
                  {current === 'plus'
                    ? 'You’ll see the prorated price before you confirm. '
                    : 'Renews automatically at the same price until you cancel. Cancel in Settings → Manage and you keep your perks until the period ends. '}
                  Taxes may apply. By subscribing you agree to the{' '}
                  <Link href="/terms" className="underline">
                    Terms
                  </Link>
                  .
                </p>
              </form>
            ) : null}
          </section>

          <ul className="grid gap-4 sm:grid-cols-2 lg:col-start-1 lg:row-start-2">
            {perks.map(({ icon: Icon, title, body }, i) => (
              <motion.li
                key={`${tier}-${title}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springs.smooth, delay: 0.04 * i }}
                className="flex gap-3"
              >
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/8',
                    isSelect ? 'text-gold' : 'text-brand-400',
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block font-extrabold">{title}</span>
                  <span className="text-ink-400 text-sm">{body}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>

        <Compare allowances={entitlements.allowances} current={current} />
        <Packs packs={packs} live={live} entitlements={entitlements} />
      </div>
    </div>
  )
}

function PlanOption({ plan: p, active, onSelect }: { plan: Plan; active: boolean; onSelect: () => void }) {
  const accent = p.tier === 'select' ? 'gold' : 'brand'
  return (
    <label
      className={cn(
        'relative flex cursor-pointer items-center gap-3 rounded-3xl border-2 p-4 transition has-[input:focus-visible]:ring-4',
        active
          ? accent === 'gold'
            ? 'border-gold bg-gold/10 has-[input:focus-visible]:ring-gold/40'
            : 'border-brand-400 bg-brand-400/10 has-[input:focus-visible]:ring-brand-400/40'
          : 'border-white/10 hover:border-white/25',
      )}
    >
      <input type="radio" name="plan" value={p.key} checked={active} onChange={onSelect} className="sr-only" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-lg font-extrabold">{p.label}</span>
          {p.badge ? (
            <span
              className={cn(
                'text-ink-950 rounded-full px-2 py-0.5 text-[10px] font-black tracking-wider uppercase',
                accent === 'gold' ? 'bg-gold' : 'bg-brand-400',
              )}
            >
              {p.badge}
            </span>
          ) : null}
        </span>
        <span className="text-ink-400 mt-0.5 block text-sm">
          {billingLine(p)}
          {p.savingsPct ? (
            <span className={cn('block font-bold', accent === 'gold' ? 'text-gold' : 'text-brand-400')}>
              Save {p.savingsPct}%
            </span>
          ) : null}
        </span>
      </span>
      <span className="shrink-0 text-right whitespace-nowrap">
        <span className="text-2xl font-extrabold tabular-nums">{formatMoney(p.perMonthCents, p.currency)}</span>
        <span className="text-ink-400 text-sm">/mo</span>
      </span>
      {active ? (
        <span
          className={cn(
            'text-ink-950 absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full',
            accent === 'gold' ? 'bg-gold' : 'bg-brand-400',
          )}
        >
          <Check className="size-4" strokeWidth={3} />
        </span>
      ) : null}
    </label>
  )
}

function MembershipStatus({ entitlements, currentTier }: { entitlements: Entitlements; currentTier: string }) {
  const sub = entitlements.subscription
  const select = currentTier === 'select'
  return (
    <div>
      <p className="font-display flex items-center gap-2 text-4xl leading-none font-semibold">
        {select ? <Gem className="text-gold size-8" /> : <Crown className="text-brand-400 size-8" />}
        {select ? 'You’re on Select' : 'You’re on Plus'}
      </p>
      {sub?.status === 'past_due' ? (
        <p className="border-gold/40 bg-gold/10 mt-4 flex gap-2 rounded-2xl border p-3 text-sm">
          <AlertTriangle className="text-gold mt-0.5 size-4 shrink-0" />
          Your last payment didn’t go through. Update your card to keep your membership.
        </p>
      ) : (
        <p className="text-ink-300 mt-3">
          {sub?.current_period_end
            ? `${sub.cancel_at_period_end ? 'Your perks run until' : 'Renews'} ${formatDate(sub.current_period_end)}.`
            : 'All perks are active.'}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {sub?.status === 'past_due' ? null : (
          <Button size="sm" asChild>
            <Link href="/likes">See who likes you</Link>
          </Button>
        )}
        {sub ? (
          <form action="/api/stripe/portal" method="post">
            <Button
              size="sm"
              variant={sub.status === 'past_due' ? 'primary' : 'ghost'}
              type="submit"
              className={cn(sub.status !== 'past_due' && 'text-ink-100 hover:bg-white/10')}
            >
              {sub.status === 'past_due' ? 'Update payment method' : 'Manage subscription'}
            </Button>
          </form>
        ) : null}
      </div>
    </div>
  )
}

function Compare({ allowances, current }: { allowances: Allowances; current: string }) {
  const rows = compareRows(allowances)
  const cell = (v: string | boolean) =>
    v === true ? (
      <Check className="mx-auto size-5" strokeWidth={2.6} aria-label="Included" />
    ) : v === false ? (
      <Minus className="text-ink-600 mx-auto size-4" aria-label="Not included" />
    ) : (
      <span className="text-sm font-bold">{v}</span>
    )
  return (
    <section aria-labelledby="compare-heading" className="mt-16">
      <h2 id="compare-heading" className="font-display text-3xl font-semibold sm:text-4xl">
        Compare memberships
      </h2>
      {/* Scrolls sideways on small phones, so it takes keyboard focus to be scrollable without a pointer. */}
      <div
        role="group"
        aria-labelledby="compare-heading"
        tabIndex={0}
        className="mt-6 overflow-x-auto rounded-[1.5rem] border border-white/10"
      >
        <table className="w-full min-w-[34rem] text-left">
          <thead>
            <tr className="border-b border-white/10">
              <th scope="col" className="p-4 text-sm font-bold text-transparent">
                Feature
              </th>
              {(['free', 'plus', 'select'] as const).map((t) => (
                <th
                  key={t}
                  scope="col"
                  className={cn(
                    'w-28 p-4 text-center text-sm font-black tracking-wider uppercase',
                    t === 'select' ? 'text-gold' : t === 'plus' ? 'text-brand-300' : 'text-ink-300',
                  )}
                >
                  {t === 'free' ? 'Free' : t === 'plus' ? 'Plus' : 'Select'}
                  {current === t ? <span className="text-ink-400 block text-[10px] tracking-normal">You</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-white/5 last:border-0">
                <th scope="row" className="text-ink-200 p-4 text-sm font-semibold">
                  {row.label}
                </th>
                <td className="text-ink-300 p-4 text-center">{cell(row.free)}</td>
                <td className="text-brand-300 p-4 text-center">{cell(row.plus)}</td>
                <td className="text-gold bg-gold/[0.04] p-4 text-center">{cell(row.select)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Packs({ packs, live, entitlements }: { packs: Pack[]; live: boolean; entitlements: Entitlements }) {
  return (
    <section id="packs" aria-labelledby="packs-heading" className="mt-16 scroll-mt-6">
      <h2 id="packs-heading" className="font-display text-3xl font-semibold sm:text-4xl">
        Top up anytime
      </h2>
      <p className="text-ink-400 mt-2">
        One-time packs, for any membership. They never expire.
        {entitlements.star_credits || entitlements.boost_credits
          ? ` You have ${entitlements.star_credits} extra star${entitlements.star_credits === 1 ? '' : 's'} and ${entitlements.boost_credits} boost${entitlements.boost_credits === 1 ? '' : 's'}.`
          : ''}
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {(['star', 'boost'] as const).map((kind) => (
          <div key={kind} className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
            <p className="flex items-center gap-2 font-extrabold">
              {kind === 'star' ? (
                <Star className="text-gold size-5 fill-current" />
              ) : (
                <Rocket className="text-brand-400 size-5" />
              )}
              {kind === 'star' ? 'Stars' : 'Boosts'}
            </p>
            <p className="text-ink-400 mt-1 text-sm">
              {kind === 'star'
                ? 'Show up first in their likes, with your note.'
                : '30 minutes at the front of the line nearby.'}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {packs
                .filter((p) => p.kind === kind)
                .map((pack) => (
                  <form
                    key={pack.key}
                    action="/api/stripe/checkout"
                    method="post"
                    onSubmit={() => {
                      track('pack_click', { pack: pack.key, reason: 'premium' })
                      track('checkout_start', { pack: pack.key }, { now: true })
                    }}
                  >
                    <input type="hidden" name="pack" value={pack.key} />
                    <button
                      type="submit"
                      disabled={!live || !pack.priceId}
                      className={cn(
                        'relative flex w-full flex-col items-center rounded-2xl border-2 px-2 pt-4 pb-3 transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-60',
                        pack.badge === 'Popular' ? 'border-brand-400 bg-brand-400/10' : 'border-white/12',
                      )}
                    >
                      {/* The name is built from the visible text, so voice control matches what people see. */}
                      <span className="sr-only">Buy </span>
                      <span className="font-display text-3xl leading-none font-semibold">{pack.quantity}</span>
                      <span className="sr-only">
                        {' '}
                        {kind === 'star' ? 'star' : 'boost'}
                        {pack.quantity === 1 ? '' : 's'} for{' '}
                      </span>
                      <span className="mt-2 text-sm font-extrabold">
                        {formatMoney(pack.amountCents, pack.currency)}
                      </span>
                      <span className="text-ink-400 text-[10px] font-semibold">
                        <span className="sr-only">, </span>
                        {formatMoney(pack.eachCents, pack.currency)} each
                      </span>
                      {pack.badge ? (
                        <span className="bg-brand-400 text-ink-950 absolute -top-2 rounded-full px-2 text-[9px] font-black tracking-wider uppercase">
                          <span className="sr-only">, </span>
                          {pack.badge}
                        </span>
                      ) : null}
                    </button>
                  </form>
                ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
