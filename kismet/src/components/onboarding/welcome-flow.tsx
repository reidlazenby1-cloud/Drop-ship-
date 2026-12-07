'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CircleCheck,
  Crown,
  Gem,
  Hourglass,
  Lock,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
} from 'lucide-react'
import { SamePageOrb } from '@/components/cards/same-page-orb'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { VennMark } from '@/components/brand/venn-mark'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { plusPerks, selectPerks } from '@/components/premium/paywall-sheet'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { fire } from '@/lib/client/fire'
import { publicPhotoUrl } from '@/lib/photos'
import { matchReasons, scoreTier } from '@/lib/compat'
import { formatMoney, type Plan } from '@/config/plans'
import { brand } from '@/config/brand'
import { springs, stagger } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { InterestOption } from '@/lib/data/catalog'
import type { Allowances, DailyPick, DailyPicks, MemberTier, ViewerSummary } from '@/lib/types'
import type { VerificationState } from '@/lib/verification'

export type WelcomePlans = { plus: Plan | null; select: Plan | null }
type Phase = 'reveal' | 'upgrade' | 'verify'

/**
 * After the last onboarding step: the reveal (the Same Page orb settles on today's strongest match, then
 * the real picks), an optional look at Plus and Select, and the verification nudge. Every screen has a
 * plain way forward; nothing here is required to get into the app.
 */
export function WelcomeFlow({
  firstName,
  picks,
  viewer,
  interests,
  tier,
  allowances,
  plans,
  verification,
  hasApprovedPhoto,
  urlStep,
}: {
  firstName: string
  picks: DailyPicks | null
  viewer: ViewerSummary
  interests: InterestOption[]
  tier: MemberTier | null
  allowances: Allowances | null
  plans: WelcomePlans
  verification: VerificationState['status'] | null
  hasApprovedPhoto: boolean
  urlStep: string | null
}) {
  const phases = useMemo<Phase[]>(() => {
    const list: Phase[] = ['reveal']
    // Nothing to sell to Select members; an unknown tier (entitlements didn't load) gets no upsell either.
    if (tier === 'free' || tier === 'plus') list.push('upgrade')
    if (verification !== 'approved' && verification !== 'pending') list.push('verify')
    return list
  }, [tier, verification])

  const [index, setIndex] = useState(() => Math.max(0, phases.indexOf(urlStep as Phase)))
  const [direction, setDirection] = useState(1)
  const phase = phases[index] ?? 'reveal'
  const focusHeading = useRef(false)
  const unlocked = picks?.picks ?? []
  const landing = unlocked.length > 0 ? '/today' : '/discover?welcome=1'

  const record = useCallback((step: Phase | 'done') => {
    fire(getSupabaseBrowser().rpc('save_onboarding_progress', { p_step: step }))
  }, [])

  useEffect(() => {
    record(phase)
    if (new URLSearchParams(window.location.search).get('step') !== phase) {
      window.history.replaceState(null, '', `?step=${phase}`)
    }
    // Only on arrival; later phases are recorded as they're reached.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const show = useCallback(
    (next: number, history: 'push' | 'none' = 'push') => {
      const target = phases[next]
      if (!target) return
      setDirection(next >= index ? 1 : -1)
      setIndex(next)
      focusHeading.current = true
      if (history === 'push') {
        window.history.pushState({ onboardingFrom: index }, '', `?step=${target}`)
        record(target)
      }
      window.scrollTo({ top: 0 })
    },
    [phases, index, record],
  )

  /** Back goes through the browser when this entry came from the previous phase, so Forward keeps working. */
  const back = () => {
    const state: unknown = window.history.state
    const from = state && typeof state === 'object' && 'onboardingFrom' in state ? state.onboardingFrom : null
    if (from === index - 1) window.history.back()
    else {
      window.history.replaceState({ onboardingFrom: null }, '', `?step=${phases[index - 1]}`)
      show(index - 1, 'none')
    }
  }

  useEffect(() => {
    const onPop = () => {
      const step = new URLSearchParams(window.location.search).get('step') as Phase | null
      const next = step ? phases.indexOf(step) : -1
      if (next >= 0) show(next, 'none')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [phases, show])

  const headingRef = (el: HTMLHeadingElement | null) => {
    if (el && focusHeading.current) {
      focusHeading.current = false
      el.focus({ preventScroll: true })
    }
  }
  const isLast = index === phases.length - 1
  const forward = () => (isLast ? undefined : show(index + 1))

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate mx-auto flex min-h-dvh w-full max-w-5xl flex-col overflow-x-clip px-5 lg:px-8">
        <div aria-hidden className="today-aura pointer-events-none absolute inset-x-0 -top-24 -z-10 h-96" />
        <header className="flex h-16 items-center justify-between pt-[env(safe-area-inset-top)]">
          {index > 0 ? (
            <button
              type="button"
              onClick={back}
              className="text-muted-foreground hover:text-foreground -ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-bold"
            >
              <ArrowLeft className="size-4" aria-hidden /> Back
            </button>
          ) : (
            <Logo markClassName="size-7" className="[&>span]:text-xl" />
          )}
          {phases.length > 1 ? (
            <ol className="flex items-center gap-1.5" aria-label="Welcome">
              {phases.map((p, i) => (
                <li
                  key={p}
                  aria-current={i === index ? 'step' : undefined}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    i === index ? 'bg-primary w-6' : i < index ? 'bg-primary/60 w-1.5' : 'bg-foreground/20 w-1.5',
                  )}
                >
                  <span className="sr-only">
                    {p === 'reveal' ? 'Your picks' : p === 'upgrade' ? 'Memberships' : 'Verification'}
                    {i < index ? ', seen' : i === index ? ', current' : ''}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </header>

        <main className="flex flex-1 flex-col pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={phase}
              initial={{ opacity: 0, x: direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={springs.sheet}
              className="flex flex-1 flex-col"
            >
              {phase === 'reveal' ? (
                <Reveal
                  firstName={firstName}
                  picks={picks}
                  viewer={viewer}
                  interests={interests}
                  hasApprovedPhoto={hasApprovedPhoto}
                  headingRef={headingRef}
                  next={
                    isLast ? (
                      <Button size="xl" className="w-full sm:w-auto" asChild>
                        <Link href={landing} onClick={() => record('done')}>
                          {unlocked.length > 0 ? 'Meet today’s picks' : `Start exploring ${brand.name}`}
                          <ArrowRight />
                        </Link>
                      </Button>
                    ) : (
                      <Button size="xl" className="w-full sm:w-auto" onClick={forward}>
                        Continue <ArrowRight />
                      </Button>
                    )
                  }
                />
              ) : null}
              {phase === 'upgrade' && tier ? (
                <Upgrade
                  tier={tier}
                  picks={picks}
                  allowances={allowances}
                  plans={plans}
                  headingRef={headingRef}
                  onPlan={() => record('done')}
                  later={
                    isLast ? (
                      <Button size="lg" variant="ghost" className="w-full" asChild>
                        <Link href={landing} onClick={() => record('done')}>
                          Not now, take me in
                        </Link>
                      </Button>
                    ) : (
                      <Button size="lg" variant="ghost" className="w-full" onClick={forward}>
                        Not now
                      </Button>
                    )
                  }
                />
              ) : null}
              {phase === 'verify' ? (
                <Verify
                  rejected={verification === 'rejected'}
                  headingRef={headingRef}
                  onVerify={() => record('done')}
                  later={
                    <Button size="lg" variant="ghost" className="w-full" asChild>
                      <Link href={landing} onClick={() => record('done')}>
                        {unlocked.length > 0 ? 'Later, show me my picks' : 'Later, take me in'}
                      </Link>
                    </Button>
                  }
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  )
}

function Reveal({
  firstName,
  picks,
  viewer,
  interests,
  hasApprovedPhoto,
  headingRef,
  next,
}: {
  firstName: string
  picks: DailyPicks | null
  viewer: ViewerSummary
  interests: InterestOption[]
  hasApprovedPhoto: boolean
  headingRef: (el: HTMLHeadingElement | null) => void
  next: React.ReactNode
}) {
  const unlocked = picks?.picks ?? []
  const locked = picks?.locked ?? []
  const top = unlocked.reduce<DailyPick | null>(
    (best, p) => (p.score && (!best?.score || p.score.total > best.score.total) ? p : best),
    null,
  )
  const labels = useMemo(() => new Map(interests.map((i) => [i.id, i.label])), [interests])
  const dateLine = picks
    ? new Date(`${picks.day}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    : null

  return (
    <div className="flex flex-col">
      <section className="flex flex-col items-center pt-4 text-center" aria-labelledby="reveal-title">
        <p className="text-muted-foreground inline-flex items-center gap-1.5 text-xs font-black tracking-[0.2em] uppercase">
          <CircleCheck className="text-success size-4" aria-hidden /> Profile complete
        </p>
        <h1
          id="reveal-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-display mt-3 max-w-xl text-[2.6rem] leading-[1.02] font-semibold text-balance outline-none sm:text-6xl"
        >
          {firstName ? `You’re on the page, ${firstName}.` : 'You’re on the page.'}
        </h1>

        <div className="relative my-6 flex h-48 w-full items-center justify-center">
          <div
            aria-hidden
            className="bg-brand-600/25 pointer-events-none absolute top-1/2 left-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          />
          {top?.score ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...springs.land, delay: 0.15 }}
            >
              <div className="scale-[1.9]">
                <SamePageOrb value={top.score.total} size="lg" label="match" />
              </div>
            </motion.div>
          ) : (
            <VennMark state="waiting" className="w-44" />
          )}
        </div>
        <p className="text-muted-foreground max-w-md text-[15px] text-pretty">
          {top?.score
            ? `Your answers just found today’s strongest Same Page match: ${top.score.total} out of 100${top.name ? `, with ${top.name}` : ''}.`
            : 'Your Same Page profile is ready. As people who fit what you want come along, they’ll show up here first.'}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="picks-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            {dateLine ? (
              <p className="text-muted-foreground text-xs font-black tracking-[0.2em] uppercase">{dateLine}</p>
            ) : null}
            <h2 id="picks-title" className="font-display mt-1 text-4xl leading-none font-semibold tracking-tight">
              Today&rsquo;s <em className="text-brand-500 font-medium">Kismet</em>
            </h2>
          </div>
          {unlocked.length > 0 ? (
            <p className="text-muted-foreground text-sm font-bold">
              {unlocked.length} {unlocked.length === 1 ? 'pick' : 'picks'} for you · new every morning
            </p>
          ) : null}
        </div>

        {unlocked.length > 0 ? (
          <ol
            aria-label="Today’s picks"
            tabIndex={0}
            className="no-scrollbar -mx-5 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0"
          >
            {unlocked.slice(0, 3).map((pick, i) => (
              <motion.li
                key={pick.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springs.smooth, delay: 0.35 + stagger(i, 0.08) }}
                className="w-[72%] shrink-0 snap-start sm:w-auto"
              >
                <PickPreview
                  pick={pick}
                  reason={
                    pick.score
                      ? matchReasons(viewer, pick, pick.score, (id) => labels.get(id) ?? id.replace(/_/g, ' '))[0]
                      : undefined
                  }
                />
              </motion.li>
            ))}
          </ol>
        ) : (
          <div className="border-border mt-5 flex flex-col items-center rounded-[2rem] border-2 border-dashed px-6 py-10 text-center">
            <h3 className="font-display text-2xl font-semibold">No picks yet today</h3>
            <p className="text-muted-foreground mt-2 max-w-sm text-sm text-pretty">
              We pick from people near you who fit what you&rsquo;re looking for, and there&rsquo;s no one new to show
              right now. Picks refresh every morning, and you can explore everyone in the meantime.
            </p>
          </div>
        )}

        {locked.length > 0 ? (
          <div className="border-border bg-card mt-4 flex items-center gap-4 rounded-3xl border p-4">
            <div className="flex -space-x-4" aria-hidden>
              {locked.slice(0, 3).map((l, i) => (
                <div
                  key={l.position}
                  className="ring-card from-brand-500/70 to-ink-900 relative size-14 overflow-hidden rounded-2xl bg-gradient-to-br ring-4"
                  style={{ zIndex: 3 - i, rotate: `${(i - 1) * 5}deg` }}
                >
                  {l.blur && l.blur.length > 16 ? (
                    // A ~10px placeholder scaled up and blurred: no face, no name, by design.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.blur} alt="" className="size-full scale-125 object-cover blur-md" />
                  ) : null}
                  <span className="font-display absolute inset-0 flex items-center justify-center bg-black/30 text-lg font-semibold text-white tabular-nums">
                    {l.score}
                  </span>
                </div>
              ))}
            </div>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs font-black tracking-widest uppercase">
                <Lock className="size-3.5" aria-hidden /> {locked.length} more {locked.length === 1 ? 'pick' : 'picks'}{' '}
                today
              </p>
              <p className="text-muted-foreground mt-0.5 text-sm">
                Scores up to {Math.max(...locked.map((l) => l.score))}, waiting behind a membership.
              </p>
            </div>
          </div>
        ) : null}

        {!hasApprovedPhoto ? (
          <p className="bg-muted mt-4 flex gap-2.5 rounded-2xl p-4 text-sm">
            <Hourglass className="text-link mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Your photos are with our review team. You can like people right away, and they&rsquo;ll see your profile
              as soon as a photo is approved.
            </span>
          </p>
        ) : null}
      </section>

      <div className="mt-8 flex justify-center">{next}</div>
    </div>
  )
}

/** A pick as it appears on Today, without the buttons: a preview, not a decision. */
function PickPreview({ pick, reason }: { pick: DailyPick; reason?: string }) {
  const photo = pick.photos[0]
  const tier = pick.score ? scoreTier(pick.score.total) : null
  return (
    <article className="bg-ink-900 relative isolate aspect-[4/5] overflow-hidden rounded-[2rem] text-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={publicPhotoUrl(photo?.path) ?? ''}
        alt=""
        className="size-full object-cover"
        style={photo?.blur ? { backgroundImage: `url(${photo.blur})`, backgroundSize: 'cover' } : undefined}
        fetchPriority={pick.position === 1 ? 'high' : 'auto'}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/10" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <span className="font-display text-xl font-medium text-white/90 italic drop-shadow">No. {pick.position}</span>
        {pick.score ? <SamePageOrb value={pick.score.total} size="sm" /> : null}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-4">
        {tier ? (
          <span className="text-brand-300 mb-1 block text-[11px] font-black tracking-[0.18em] uppercase">
            {tier.label}
          </span>
        ) : null}
        <h3 className="font-display text-[1.75rem] leading-none font-semibold">
          {pick.name} <span className="font-normal text-white/75">{pick.age}</span>
          {pick.verified ? <VerifiedBadge className="ml-1.5 size-[0.7em]" /> : null}
        </h3>
        {pick.city ? <p className="mt-1 text-sm font-semibold text-white/70">{pick.city}</p> : null}
        {reason ? (
          <p className="mt-3 inline-flex rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold backdrop-blur-md">
            {reason}
          </p>
        ) : null}
      </div>
    </article>
  )
}

function Upgrade({
  tier,
  picks,
  allowances,
  plans,
  headingRef,
  onPlan,
  later,
}: {
  tier: MemberTier
  picks: DailyPicks | null
  allowances: Allowances | null
  plans: WelcomePlans
  headingRef: (el: HTMLHeadingElement | null) => void
  onPlan: () => void
  later: React.ReactNode
}) {
  const hasPicks = (picks?.picks.length ?? 0) > 0
  const free = [
    picks ? `${picks.unlocked} picks a day` : null,
    allowances ? `${allowances.free_likes} likes a day` : null,
    'chat and every safety tool',
  ].filter(Boolean)
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col pt-4">
      <p className="text-muted-foreground text-xs font-black tracking-[0.2em] uppercase">Optional</p>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display mt-2 text-[2.5rem] leading-[1.04] font-semibold text-balance outline-none sm:text-5xl"
      >
        {tier === 'plus' ? 'Want to be seen first?' : hasPicks ? 'Want more picks like these?' : 'Want more reach?'}
      </h1>
      <p className="text-muted-foreground mt-3 max-w-xl text-base text-pretty">
        {tier === 'plus'
          ? `You have ${brand.premiumName}. ${brand.selectName} puts your likes at the front of the line, with all ten picks every day.`
          : `Free is a real way to date here: ${free.join(', ')}. If you want more, there are two ways up.`}
      </p>

      <div className={cn('mt-7 grid gap-4', tier === 'free' && 'md:grid-cols-2')}>
        {tier === 'free' ? (
          <TierCard tier="plus" plan={plans.plus} perks={plusPerks(allowances ?? undefined)} onPlan={onPlan} />
        ) : null}
        <TierCard
          tier="select"
          plan={plans.select}
          perks={selectPerks(allowances ?? undefined)}
          onPlan={onPlan}
          primary={tier === 'plus'}
        />
      </div>

      <p className="text-muted-foreground mt-5 text-center text-sm">
        Cancel anytime. Nothing is charged unless you choose a plan.
      </p>
      <div className="mx-auto mt-3 w-full max-w-sm">{later}</div>
    </div>
  )
}

function TierCard({
  tier,
  plan,
  perks,
  onPlan,
  primary = tier === 'plus',
}: {
  tier: 'plus' | 'select'
  plan: Plan | null
  perks: string[]
  onPlan: () => void
  primary?: boolean
}) {
  const select = tier === 'select'
  const Icon = select ? Gem : Crown
  const name = select ? brand.selectName : brand.premiumName
  return (
    <article
      aria-labelledby={`tier-${tier}`}
      className={cn(
        'bg-card flex flex-col rounded-[1.75rem] border-2 p-5',
        select ? 'border-gold/50' : 'border-brand-400/60',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={`tier-${tier}`} className="flex items-center gap-2 text-lg font-extrabold">
          <Icon className={cn('size-5', select ? 'text-gold' : 'text-brand-500')} aria-hidden /> {name}
        </h2>
        {plan ? (
          <p className="text-right text-sm leading-tight">
            <span className="text-muted-foreground block text-[11px] font-bold tracking-wider uppercase">from</span>
            <span className="font-extrabold">{formatMoney(plan.perMonthCents, plan.currency)}</span>
            <span className="text-muted-foreground">/mo</span>
          </p>
        ) : null}
      </div>
      <ul className="mt-4 grid flex-1 gap-2">
        {perks.map((perk) => (
          <li key={perk} className="flex items-center gap-2.5 text-[15px] font-semibold">
            <span
              className={cn(
                'text-ink-950 flex size-5 shrink-0 items-center justify-center rounded-full',
                select ? 'bg-gold' : 'bg-brand-400',
              )}
            >
              <Check className="size-3.5" strokeWidth={3} aria-hidden />
            </span>
            {perk}
          </li>
        ))}
      </ul>
      <Button
        asChild
        size="lg"
        variant={primary ? 'primary' : 'outline'}
        className={cn('mt-5 w-full', primary && select && 'bg-gold text-ink-950 hover:bg-gold/90')}
      >
        <Link href={`/premium?tier=${tier}`} onClick={onPlan}>
          See {select ? 'Select' : 'Plus'} plans
        </Link>
      </Button>
    </article>
  )
}

function Verify({
  rejected,
  headingRef,
  onVerify,
  later,
}: {
  rejected: boolean
  headingRef: (el: HTMLHeadingElement | null) => void
  onVerify: () => void
  later: React.ReactNode
}) {
  const how = [
    { icon: Camera, text: 'A quick selfie copying a pose we pick. About a minute.' },
    { icon: UserRoundCheck, text: 'A real person compares it with your photos.' },
    { icon: Trash2, text: 'Only our review team sees it, and it’s deleted once reviewed.' },
  ]
  const perks = [
    'The Verified badge on your card and in every chat',
    'You show up for members who only want verified matches',
    'A small lift in where you show up',
  ]
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col pt-4">
      <span className="bg-azure/15 flex size-16 items-center justify-center rounded-3xl" aria-hidden>
        <BadgeCheck className="fill-azure size-9 stroke-white" strokeWidth={2.25} />
      </span>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display mt-5 text-[2.5rem] leading-[1.04] font-semibold text-balance outline-none"
      >
        {rejected ? 'Try verification again' : 'Get the Verified badge'}
      </h1>
      <p className="text-muted-foreground mt-3 text-base text-pretty">
        Show people you&rsquo;re really you, before you&rsquo;ve even said hello.
      </p>
      <ol className="mt-6 grid gap-3">
        {how.map(({ icon: Icon, text }, i) => (
          <li key={text} className="flex items-start gap-3">
            <span className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full">
              <Icon className="size-4" aria-hidden />
              <span className="sr-only">Step {i + 1}:</span>
            </span>
            <span className="pt-1.5 text-[15px] font-semibold">{text}</span>
          </li>
        ))}
      </ol>
      <section aria-labelledby="verify-perks" className="glass mt-6 rounded-2xl p-4">
        <h2 id="verify-perks" className="flex items-center gap-2 text-xs font-black tracking-widest uppercase">
          <ShieldCheck className="text-azure size-4" aria-hidden /> What you get
        </h2>
        <ul className="mt-2 grid gap-1.5 text-sm">
          {perks.map((perk) => (
            <li key={perk} className="flex gap-2">
              <Check className="text-success mt-0.5 size-4 shrink-0" strokeWidth={3} aria-hidden /> {perk}
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-7 grid gap-2">
        <Button size="xl" asChild>
          <Link href="/verify" onClick={onVerify}>
            <BadgeCheck /> Verify now
          </Link>
        </Button>
        {later}
      </div>
    </div>
  )
}
