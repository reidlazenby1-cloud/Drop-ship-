'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Crown,
  Eye,
  Infinity as InfinityIcon,
  Lock,
  Rocket,
  RotateCcw,
  SlidersHorizontal,
  Star,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { formatMoney, type Plan } from '@/config/plans'
import type { Allowances, Entitlements } from '@/lib/types'
import { cn } from '@/lib/utils'

function perksFor(a: Allowances) {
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
    {
      icon: Star,
      title: `${a.max_superlikes} stars a day`,
      body: 'Stars put you first in their likes, with your note.',
    },
    { icon: Rocket, title: 'A boost every week', body: '30 minutes at the front of the line in your area.' },
    { icon: RotateCcw, title: 'Rewind', body: 'Passed on someone by accident? Take it back.' },
    {
      icon: SlidersHorizontal,
      title: 'Dealbreaker filters',
      body: 'Filter by kids, drinking, smoking and minimum match score.',
    },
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
  live,
  entitlements,
  notice,
}: {
  plans: Plan[]
  live: boolean
  entitlements: Entitlements
  notice: string | null
}) {
  const [selected, setSelected] = useState<Plan['key']>(
    plans.find((p) => p.badge === 'Most popular')?.key ?? plans[0]?.key ?? 'premium_monthly',
  )
  const plan = plans.find((p) => p.key === selected)
  const sub = entitlements.subscription
  const perks = perksFor(entitlements.allowances)

  return (
    <div className="grain bg-ink-950 text-ink-50 relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="bg-brand-400/15 pointer-events-none absolute -top-40 left-1/2 size-[44rem] -translate-x-1/2 rounded-full blur-3xl"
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
            <p className="text-brand-300 flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] uppercase">
              <Crown className="size-4" /> {brand.premiumName}
            </p>
            <h1 className="font-display mt-4 text-[3rem] leading-[1.02] font-semibold sm:text-[4.25rem]">
              Stop guessing.
              <br />
              <span className="text-brand-400">Start matching.</span>
            </h1>
            <p className="text-ink-300 mt-4 max-w-md sm:text-lg">
              Everything in {brand.name}, with the limits off. For people who are serious about meeting someone.
            </p>
          </header>

          <section
            aria-label={entitlements.premium ? 'Your membership' : 'Plans'}
            className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
          >
            {entitlements.premium ? (
              <div>
                <p className="font-display flex items-center gap-2 text-4xl leading-none font-semibold">
                  <Crown className="text-brand-400 size-8" /> You’re a member
                </p>
                {sub?.status === 'past_due' ? (
                  <p className="border-gold/40 bg-gold/10 mt-4 flex gap-2 rounded-2xl border p-3 text-sm">
                    <AlertTriangle className="text-gold mt-0.5 size-4 shrink-0" />
                    Your last payment didn’t go through. Update your card to keep {brand.premiumName}.
                  </p>
                ) : (
                  <p className="text-ink-300 mt-3">
                    {sub?.current_period_end
                      ? `${sub.cancel_at_period_end ? 'Your perks run until' : 'Renews'} ${formatDate(sub.current_period_end)}.`
                      : 'All perks are active.'}
                  </p>
                )}
                <div className="mt-6 grid gap-2">
                  {sub?.status === 'past_due' ? null : (
                    <Button size="lg" asChild>
                      <Link href="/likes">See who likes you</Link>
                    </Button>
                  )}
                  {sub ? (
                    <form action="/api/stripe/portal" method="post">
                      <Button
                        size="lg"
                        variant={sub.status === 'past_due' ? 'primary' : 'ghost'}
                        type="submit"
                        className={cn('w-full', sub.status !== 'past_due' && 'text-ink-100 hover:bg-white/10')}
                      >
                        {sub.status === 'past_due' ? 'Update payment method' : 'Manage subscription'}
                      </Button>
                    </form>
                  ) : null}
                </div>
              </div>
            ) : (
              <form action="/api/stripe/checkout" method="post">
                <fieldset className="min-w-0">
                  <legend className="text-ink-400 text-sm font-black tracking-widest uppercase">Pick your plan</legend>
                  <div className="mt-4 grid gap-3">
                    {plans.map((p) => {
                      const active = p.key === selected
                      return (
                        <label
                          key={p.key}
                          className={cn(
                            'has-[input:focus-visible]:ring-brand-400/40 relative flex cursor-pointer items-center gap-3 rounded-3xl border-2 p-4 transition has-[input:focus-visible]:ring-4',
                            active ? 'border-brand-400 bg-brand-400/10' : 'border-white/10 hover:border-white/25',
                          )}
                        >
                          <input
                            type="radio"
                            name="plan"
                            value={p.key}
                            checked={active}
                            onChange={() => setSelected(p.key)}
                            className="sr-only"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-lg font-extrabold">{p.label}</span>
                              {p.badge ? (
                                <span className="bg-brand-400 text-ink-950 rounded-full px-2 py-0.5 text-[10px] font-black tracking-wider uppercase">
                                  {p.badge}
                                </span>
                              ) : null}
                            </span>
                            <span className="text-ink-400 mt-0.5 block text-sm">
                              {billingLine(p)}
                              {p.savingsPct ? (
                                <span className="text-brand-400 block font-bold">Save {p.savingsPct}%</span>
                              ) : null}
                            </span>
                          </span>
                          <span className="shrink-0 text-right whitespace-nowrap">
                            <span className="text-2xl font-extrabold tabular-nums">
                              {formatMoney(p.perMonthCents, p.currency)}
                            </span>
                            <span className="text-ink-400 text-sm">/mo</span>
                          </span>
                          {active ? (
                            <span className="bg-brand-400 text-ink-950 absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full">
                              <Check className="size-4" strokeWidth={3} />
                            </span>
                          ) : null}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
                {notice ? <p className="text-ink-200 mt-4 rounded-2xl bg-white/8 p-3 text-sm">{notice}</p> : null}
                {!live ? (
                  <p className="border-gold/40 bg-gold/10 text-ink-100 mt-4 rounded-2xl border p-3 text-sm">
                    Checkout isn&apos;t connected yet. Add your Stripe keys and run{' '}
                    <code className="font-mono">npm run stripe:setup</code>.
                  </p>
                ) : null}
                <Button type="submit" size="xl" className="mt-5 w-full" disabled={!live || !plan?.priceId}>
                  Get {brand.premiumName}
                  {plan ? ` · ${formatMoney(plan.amountCents, plan.currency)}` : ''}
                </Button>
                <p className="text-ink-400 mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold">
                  <Lock className="size-3.5" /> Secure checkout by Stripe · Cancel anytime
                </p>
                <p className="text-ink-400 mt-2 text-center text-xs leading-relaxed">
                  Renews automatically at the same price until you cancel. Cancel in Settings → Manage and you keep{' '}
                  {brand.premiumName} until the period ends. Taxes may apply. By subscribing you agree to the{' '}
                  <Link href="/terms" className="underline">
                    Terms
                  </Link>
                  .
                </p>
              </form>
            )}
          </section>

          <ul className="grid gap-4 sm:grid-cols-2 lg:col-start-1 lg:row-start-2">
            {perks.map(({ icon: Icon, title, body }, i) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i, type: 'spring', stiffness: 260, damping: 26 }}
                className="flex gap-3"
              >
                <span className="text-brand-400 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/8">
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
      </div>
    </div>
  )
}
