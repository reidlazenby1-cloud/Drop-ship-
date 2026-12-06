'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, Heart, Lock, MessageCircle, Sparkles, Star, X } from 'lucide-react'
import { toast } from 'sonner'
import { SamePageOrb } from '@/components/cards/same-page-orb'
import { MatchCelebration } from '@/components/discover/match-celebration'
import { PaywallSheet, type PaywallReason } from '@/components/premium/paywall-sheet'
import { NotificationBell } from '@/components/app/nav'
import { Button } from '@/components/ui/button'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { publicPhotoUrl } from '@/lib/photos'
import { matchReasons, scoreTier } from '@/lib/compat'
import { brand } from '@/config/brand'
import { cn } from '@/lib/utils'
import { springs } from '@/lib/motion'
import type { InterestOption } from '@/lib/data/catalog'
import type {
  DailyPick,
  DailyPicks,
  Entitlements,
  LockedPick,
  MemberTier,
  ProfileCard,
  SwipeResult,
  ViewerSummary,
} from '@/lib/types'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { VennMark } from '@/components/brand/venn-mark'

const spring = springs.smooth

function useCountdown(target: string) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [])
  if (now === null) return null
  const ms = Math.max(0, new Date(target).getTime() - now)
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/**
 * Today's Kismet: a few curated picks a day, presented like an editorial spread rather than a deck.
 * Each pick explains itself with the Same Page reasons; locked picks tease the score only.
 */
export function TodayView(props: {
  initial: DailyPicks
  viewer: ViewerSummary
  entitlements: Entitlements
  interests: InterestOption[]
  firstMatch: boolean
  firstName: string | null
}) {
  const { viewer } = props
  const [picks, setPicks] = useState<DailyPick[]>(props.initial.picks)
  const [ent, setEnt] = useState(props.entitlements)
  const [match, setMatch] = useState<{ card: ProfileCard; matchId: string } | null>(null)
  const [firstMatch, setFirstMatch] = useState(props.firstMatch)
  const [paywall, setPaywall] = useState<{ reason: PaywallReason; resetsAt?: string | null } | null>(null)
  const countdown = useCountdown(props.initial.next_at)

  const interestLabels = useMemo(
    () => Object.fromEntries(props.interests.map((i) => [i.id, { label: i.label, emoji: i.emoji }])),
    [props.interests],
  )
  const dateLine = useMemo(
    () =>
      new Date(`${props.initial.day}T12:00:00`).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    [props.initial.day],
  )

  const act = async (pick: DailyPick, action: 'pass' | 'like' | 'superlike') => {
    const previous = pick.my_swipe ?? null
    setPicks((all) => all.map((p) => (p.id === pick.id ? { ...p, my_swipe: action } : p)))
    const { data, error } = await getSupabaseBrowser().rpc('swipe', { p_target: pick.id, p_action: action })
    const revert = () => setPicks((all) => all.map((p) => (p.id === pick.id ? { ...p, my_swipe: previous } : p)))
    if (error) {
      revert()
      toast.error(friendlyError(error))
      return
    }
    const result = data as unknown as SwipeResult
    if (result.status === 'limit_reached') {
      revert()
      setPaywall({ reason: result.kind === 'like' ? 'likes' : 'superlikes', resetsAt: result.resets_at })
      return
    }
    if (action === 'superlike') setEnt((e) => ({ ...e, superlikes_left: Math.max(0, e.superlikes_left - 1) }))
    if (result.status === 'match') {
      setPicks((all) => all.map((p) => (p.id === pick.id ? { ...p, match_id: result.match_id } : p)))
      setMatch({ card: pick, matchId: result.match_id })
    } else if (action !== 'pass') {
      toast.success(action === 'superlike' ? `Star sent to ${pick.name}.` : `You liked ${pick.name}.`)
    }
  }

  const empty = picks.length === 0 && props.initial.locked.length === 0
  const remaining = picks.filter((p) => !p.my_swipe).length

  return (
    <div className="relative mx-auto w-full max-w-5xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-16 lg:px-8 lg:pt-8">
      <div aria-hidden className="today-aura pointer-events-none absolute inset-x-0 -top-24 -z-10 h-80" />

      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-xs font-black tracking-[0.2em] uppercase">{dateLine}</p>
          <h1 className="font-display mt-2 text-[2.6rem] leading-[0.95] font-semibold tracking-tight sm:text-6xl">
            Today&rsquo;s <em className="text-brand-500 font-medium">Kismet</em>
          </h1>
          <p className="text-muted-foreground mt-3 max-w-md text-[15px] text-pretty">
            {props.firstName ? `${props.firstName}, these` : 'These'} are your strongest Same Page matches today, picked
            fresh every morning.
          </p>
        </div>
        <NotificationBell className="lg:hidden" />
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {countdown ? (
          <span className="border-border bg-card/70 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur">
            <Sparkles className="text-brand-500 size-3.5" /> New picks in {countdown}
          </span>
        ) : null}
        {picks.length > 0 ? (
          <span className="text-muted-foreground text-xs font-bold">
            {remaining > 0 ? `${remaining} waiting for you` : 'All caught up'}
          </span>
        ) : null}
      </div>

      {empty ? (
        <EmptyToday />
      ) : (
        <ol className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((pick, i) => (
            <motion.li
              key={pick.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring, delay: i * 0.06 }}
            >
              <PickCard
                pick={pick}
                reasons={
                  pick.score
                    ? matchReasons(viewer, pick, pick.score, (id) => interestLabels[id]?.label ?? id.replace(/_/g, ' '))
                    : []
                }
                superlikesLeft={ent.superlikes_left}
                onAct={(action) => void act(pick, action)}
              />
            </motion.li>
          ))}
          {props.initial.locked.length > 0 ? (
            <motion.li
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring, delay: picks.length * 0.06 }}
              className="sm:col-span-2 lg:col-span-3"
            >
              <LockedPicks
                locked={props.initial.locked}
                tier={ent.tier}
                onUnlock={() => setPaywall({ reason: 'picks' })}
              />
            </motion.li>
          ) : null}
        </ol>
      )}

      <div className="mt-10 flex justify-center">
        <Button variant="outline" asChild>
          <Link href="/discover">
            Keep exploring <ArrowRight />
          </Link>
        </Button>
      </div>

      <MatchCelebration
        match={match}
        viewer={viewer}
        firstMatch={firstMatch}
        interestLabels={interestLabels}
        onClose={() => {
          setMatch(null)
          setFirstMatch(false)
        }}
      />
      <PaywallSheet
        open={Boolean(paywall)}
        reason={paywall?.reason ?? null}
        resetsAt={paywall?.resetsAt}
        allowances={ent.allowances}
        tier={ent.tier}
        onClose={() => setPaywall(null)}
      />
    </div>
  )
}

function PickCard({
  pick,
  reasons,
  superlikesLeft,
  onAct,
}: {
  pick: DailyPick
  reasons: string[]
  superlikesLeft: number
  onAct: (action: 'pass' | 'like' | 'superlike') => void
}) {
  const photo = pick.photos[0]
  const tier = pick.score ? scoreTier(pick.score.total) : null
  const done = Boolean(pick.my_swipe) || Boolean(pick.match_id)

  return (
    <article
      className={cn(
        'group bg-ink-900 relative isolate aspect-[4/5] overflow-hidden rounded-[2rem] text-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] transition',
        pick.my_swipe === 'pass' && 'opacity-55 saturate-50',
      )}
    >
      <Link href={`/u/${pick.id}`} className="absolute inset-0 z-0" aria-label={`Open ${pick.name}'s profile`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={publicPhotoUrl(photo?.path) ?? ''}
          alt=""
          className="size-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
          style={photo?.blur ? { backgroundImage: `url(${photo.blur})`, backgroundSize: 'cover' } : undefined}
          fetchPriority={pick.position === 1 ? 'high' : 'auto'}
        />
      </Link>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <span className="font-display text-xl font-medium text-white/90 italic drop-shadow">No. {pick.position}</span>
        {pick.score ? <SamePageOrb value={pick.score.total} size="sm" /> : null}
      </div>

      <div className="absolute inset-x-0 bottom-0 p-4">
        {pick.superliked_you ? (
          <span className="bg-gold text-ink-950 mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold">
            <Star className="size-3 fill-current" /> Starred you
          </span>
        ) : tier ? (
          <span className="text-brand-300 mb-1 block text-[11px] font-black tracking-[0.18em] uppercase">
            {tier.label}
          </span>
        ) : null}
        <h2 className="font-display text-3xl leading-none font-semibold">
          {pick.name} <span className="font-normal text-white/75">{pick.age}</span>
          {pick.verified ? <VerifiedBadge className="ml-1.5 size-[0.7em]" /> : null}
        </h2>
        {pick.city ? <p className="mt-1 text-sm font-semibold text-white/70">{pick.city}</p> : null}

        {reasons.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {reasons.slice(0, 2).map((r) => (
              <li
                key={r}
                className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold backdrop-blur-md"
              >
                {r}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <AnimatePresence mode="wait" initial={false}>
            {pick.match_id ? (
              <motion.div key="match" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex-1">
                <Button asChild size="sm" className="w-full">
                  <Link href={`/matches/${pick.match_id}`}>
                    <MessageCircle /> Say hi to {pick.name}
                  </Link>
                </Button>
              </motion.div>
            ) : done ? (
              <motion.p
                key="done"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-sm font-bold backdrop-blur-md"
              >
                {pick.my_swipe === 'pass' ? (
                  'Passed'
                ) : (
                  <>
                    <Check className="size-4" /> {pick.my_swipe === 'superlike' ? 'Star sent' : 'Liked'}
                  </>
                )}
              </motion.p>
            ) : (
              <motion.div
                key="actions"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex w-full items-center gap-2"
              >
                <GlassButton label={`Pass on ${pick.name}`} onClick={() => onAct('pass')}>
                  <X className="size-5" />
                </GlassButton>
                <GlassButton
                  label={`Star ${pick.name}${superlikesLeft > 0 ? '' : ' (none left)'}`}
                  onClick={() => onAct('superlike')}
                  className="text-gold"
                >
                  <Star className="size-5 fill-current" />
                </GlassButton>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onAct('like')}
                  className="bg-primary text-primary-foreground shadow-glow ml-auto inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-extrabold"
                >
                  <Heart className="size-4 fill-current" /> Like
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  )
}

function GlassButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string
  onClick: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/12 backdrop-blur-md transition hover:bg-white/20',
        className,
      )}
    >
      {children}
    </motion.button>
  )
}

function LockedPicks({ locked, tier, onUnlock }: { locked: LockedPick[]; tier: MemberTier; onUnlock: () => void }) {
  return (
    <section className="border-border bg-card relative overflow-hidden rounded-[2rem] border p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex -space-x-5">
          {locked.slice(0, 3).map((l, i) => (
            <div
              key={l.position}
              className="ring-card from-brand-500/70 to-ink-900 relative size-20 overflow-hidden rounded-3xl bg-gradient-to-br ring-4 sm:size-24"
              style={{ zIndex: 3 - i, rotate: `${(i - 1) * 5}deg` }}
            >
              {l.blur && l.blur.length > 16 ? (
                // A ~10px placeholder scaled up and blurred: no face, no name, by design.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.blur} alt="" className="size-full scale-125 object-cover blur-md" />
              ) : null}
              <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 text-white">
                <span className="font-display text-xl leading-none font-semibold tabular-nums">{l.score}</span>
                <span className="text-[9px] font-black tracking-widest uppercase opacity-80">match</span>
              </span>
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-black tracking-widest uppercase">
            <Lock className="size-3.5" /> {locked.length} more picks today
          </p>
          <p className="font-display mt-1 text-2xl leading-tight font-semibold">
            Scores like {Math.max(...locked.map((l) => l.score))} are waiting.
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {tier === 'plus'
              ? `${brand.selectName} shows all ten picks every day, and puts your likes first in line.`
              : `${brand.premiumName} shows six picks a day and everyone who already likes you. ${brand.selectName} shows all ten.`}
          </p>
        </div>
        <Button
          onClick={onUnlock}
          className={cn('shrink-0', tier === 'plus' && 'bg-gold text-ink-950 hover:bg-gold/90')}
        >
          {tier === 'plus' ? 'Go Select' : 'Unlock picks'}
        </Button>
      </div>
    </section>
  )
}

function EmptyToday() {
  return (
    <div className="border-border mt-8 flex flex-col items-center rounded-[2rem] border-2 border-dashed px-6 py-14 text-center">
      <VennMark state="waiting" className="w-32" />
      <h2 className="font-display mt-5 text-3xl font-semibold">No picks yet today</h2>
      <p className="text-muted-foreground mt-2 max-w-sm text-pretty">
        We pick from people near you who fit what you&rsquo;re looking for. Widen your distance or age range, or check
        back tomorrow morning.
      </p>
      <Button asChild className="mt-6">
        <Link href="/discover">Explore everyone</Link>
      </Button>
    </div>
  )
}
