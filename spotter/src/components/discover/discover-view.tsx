'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronUp, Clock, LayoutGrid, Layers, Rocket, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { SwipeDeck, type SwipeAction, type SwipeDeckHandle } from './swipe-deck'
import { ActionBar } from './action-bar'
import { LikeComposer } from './like-composer'
import { MatchCelebration } from './match-celebration'
import { FiltersSheet, type DiscoveryPrefs } from './filters-sheet'
import { ProfileSlides, type LikeTarget } from '@/components/cards/profile-slides'
import { ProfileViewer } from '@/components/cards/profile-viewer'
import { ProfileGrid } from '@/components/cards/profile-grid'
import { PaywallSheet, type PaywallReason } from '@/components/premium/paywall-sheet'
import { NotificationBell } from '@/components/app/nav'
import { LogoMark } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { formatCountdown, cn } from '@/lib/utils'
import type { Entitlements, ProfileCard, SwipeResult, ViewerSummary } from '@/lib/types'
import type { InterestOption, StyleOption } from '@/lib/data/catalog'

type Props = {
  initialDeck: ProfileCard[]
  viewer: ViewerSummary
  entitlements: Entitlements
  prefs: DiscoveryPrefs
  interests: InterestOption[]
  styles: StyleOption[]
  firstMatch: boolean
  approvedPhotos: number
  paused: boolean
}

export function DiscoverView(props: Props) {
  const { viewer, interests, styles } = props
  const supabase = getSupabaseBrowser()
  const deckRef = useRef<SwipeDeckHandle>(null)
  const seen = useRef(new Set<string>())
  const loading = useRef(false)

  const [deck, setDeck] = useState<ProfileCard[]>(props.initialDeck)
  const [exhausted, setExhausted] = useState(props.initialDeck.length === 0)
  const [view, setView] = useState<'deck' | 'grid'>('deck')
  const [openCard, setOpenCard] = useState<ProfileCard | null>(null)
  const [likeTarget, setLikeTarget] = useState<{ card: ProfileCard; target: LikeTarget } | null>(null)
  const [match, setMatch] = useState<{ card: ProfileCard; matchId: string } | null>(null)
  const [firstMatch, setFirstMatch] = useState(props.firstMatch)
  const [paywall, setPaywall] = useState<{ reason: PaywallReason; resetsAt?: string | null } | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [prefs, setPrefs] = useState(props.prefs)
  const [ent, setEnt] = useState(props.entitlements)
  const [slideIndex, setSlideIndex] = useState<Record<string, number>>({})

  const interestLabels = useMemo(
    () => Object.fromEntries(interests.map((i) => [i.id, { label: i.label, emoji: i.emoji }])),
    [interests],
  )
  const styleLabels = useMemo(
    () => Object.fromEntries(styles.map((s) => [s.id, { label: s.label, emoji: s.emoji }])),
    [styles],
  )

  useWelcomeToast()

  const loadMore = async (reset = false) => {
    if (loading.current) return
    loading.current = true
    const exclude = reset ? [...seen.current] : [...seen.current, ...deck.map((c) => c.id)]
    const { data, error } = await supabase.rpc('discover_profiles', { p_limit: 20, p_exclude: exclude })
    loading.current = false
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    const fresh = (data as unknown as ProfileCard[]) ?? []
    setDeck((current) => {
      const base = reset ? [] : current
      const ids = new Set(base.map((c) => c.id))
      return [...base, ...fresh.filter((c) => !ids.has(c.id) && !seen.current.has(c.id))]
    })
    setExhausted(fresh.length === 0)
  }

  // Re-inserted cards get a fresh key so they mount centered instead of resuming their exit.
  const revisions = useRef(new Map<string, number>())
  const keyFor = (card: ProfileCard) => `${card.id}:${revisions.current.get(card.id) ?? 0}`

  const restore = (card: ProfileCard) => {
    seen.current.delete(card.id)
    revisions.current.set(card.id, (revisions.current.get(card.id) ?? 0) + 1)
    setDeck((current) => [card, ...current.filter((c) => c.id !== card.id)])
  }

  const commitSwipe = async (
    card: ProfileCard,
    action: SwipeAction,
    extra?: { comment?: string; photoId?: string; promptId?: string },
  ) => {
    seen.current.add(card.id)
    const remaining = deck.filter((c) => c.id !== card.id)
    setDeck(remaining)
    if (remaining.length <= 4 && !exhausted) void loadMore()
    // Optimistic quota so rapid taps respect the limit before the server answers.
    if (action === 'like')
      setEnt((e) => (e.likes_left === null ? e : { ...e, likes_left: Math.max(0, e.likes_left - 1) }))
    if (action === 'superlike') setEnt((e) => ({ ...e, superlikes_left: Math.max(0, e.superlikes_left - 1) }))
    const refund = () => {
      if (action === 'like') setEnt((e) => (e.likes_left === null ? e : { ...e, likes_left: e.likes_left + 1 }))
      if (action === 'superlike') setEnt((e) => ({ ...e, superlikes_left: e.superlikes_left + 1 }))
    }

    const { data, error } = await supabase.rpc('swipe', {
      p_target: card.id,
      p_action: action,
      p_comment: extra?.comment || undefined,
      p_photo_id: extra?.photoId,
      p_prompt_id: extra?.promptId,
    })
    if (error) {
      refund()
      restore(card)
      toast.error(friendlyError(error))
      return
    }
    const result = data as unknown as SwipeResult
    if (result.status === 'limit_reached') {
      restore(card)
      setEnt((e) =>
        result.kind === 'like'
          ? { ...e, likes_left: 0, likes_reset_at: result.resets_at }
          : { ...e, superlikes_left: 0, superlikes_reset_at: result.resets_at },
      )
      setPaywall({ reason: result.kind === 'like' ? 'likes' : 'superlikes', resetsAt: result.resets_at })
      return
    }
    if (result.status === 'match') setMatch({ card, matchId: result.match_id })
  }

  const guardedSwipe = (action: SwipeAction) => {
    if (action === 'like' && ent.likes_left === 0) {
      setPaywall({ reason: 'likes', resetsAt: ent.likes_reset_at })
      return
    }
    if (action === 'superlike' && ent.superlikes_left === 0) {
      setPaywall({ reason: 'superlikes', resetsAt: ent.superlikes_reset_at })
      return
    }
    deckRef.current?.swipe(action)
  }

  const removeFromDeck = (card: ProfileCard) => {
    seen.current.add(card.id)
    setDeck((current) => current.filter((c) => c.id !== card.id))
  }

  const rewind = async () => {
    if (!ent.premium) {
      setPaywall({ reason: 'rewind' })
      return
    }
    const { data, error } = await supabase.rpc('rewind_last_swipe')
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    const result = data as { status: string; profile?: ProfileCard; action?: SwipeAction }
    if (result.status === 'ok' && result.profile) {
      restore(result.profile)
      if (result.action === 'like') setEnt((e) => (e.likes_left === null ? e : { ...e, likes_left: e.likes_left + 1 }))
      toast.success('Rewound. Take another look.')
    } else if (result.status === 'already_matched') {
      toast.message("That one turned into a match. Can't take it back now.")
    } else {
      toast.message('Nothing to rewind.')
    }
  }

  const boost = async () => {
    if (!ent.premium) {
      setPaywall({ reason: 'boost' })
      return
    }
    const { data, error } = await supabase.rpc('activate_boost')
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    const result = data as { status: string; ends_at?: string; available_at?: string }
    if (result.status === 'ok' || result.status === 'active') {
      setEnt((e) => ({ ...e, boost_active_until: result.ends_at ?? e.boost_active_until }))
      toast.success("Pre-workout's kicking in. You're boosted for 30 minutes.")
    } else if (result.status === 'cooldown' && result.available_at) {
      toast.message(`Next boost unlocks in ${formatCountdown(result.available_at)}.`)
    }
  }

  const sendItemLike = async ({ comment, superlike }: { comment: string; superlike: boolean }) => {
    if (!likeTarget) return
    const { card, target } = likeTarget
    if (!superlike && ent.likes_left === 0) {
      setPaywall({ reason: 'likes', resetsAt: ent.likes_reset_at })
      return
    }
    setLikeTarget(null)
    setOpenCard(null)
    await commitSwipe(card, superlike ? 'superlike' : 'like', {
      comment,
      photoId: target.kind === 'photo' ? target.photo.id : undefined,
      promptId: target.kind === 'prompt' ? target.prompt.prompt_id : undefined,
    })
  }

  const top = deck[0]
  const boostActive = Boolean(ent.boost_active_until && new Date(ent.boost_active_until) > new Date())

  return (
    <div className="flex h-[calc(100dvh-4.5rem-env(safe-area-inset-bottom))] flex-col lg:h-dvh">
      <header className="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2 lg:px-8 lg:pt-6">
        <div className="flex items-center gap-2">
          <LogoMark className="size-8 lg:hidden" />
          <h1 className="font-display text-3xl font-black tracking-tight uppercase">Discover</h1>
        </div>
        <div className="flex items-center gap-1">
          <div className="bg-muted mr-1 flex rounded-full p-1" role="tablist" aria-label="View">
            {(['deck', 'grid'] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                aria-label={v === 'deck' ? 'Swipe view' : 'Grid view'}
                onClick={() => setView(v)}
                className={cn(
                  'rounded-full p-2 transition',
                  view === v ? 'bg-background shadow-sm' : 'text-muted-foreground',
                )}
              >
                {v === 'deck' ? <Layers className="size-4" /> : <LayoutGrid className="size-4" />}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label="Filters"
            className="hover:bg-foreground/8 inline-flex size-11 items-center justify-center rounded-full"
          >
            <SlidersHorizontal className="size-5" />
          </button>
          <NotificationBell className="lg:hidden" />
        </div>
      </header>

      {props.paused || props.approvedPhotos === 0 ? (
        <div className="bg-muted mx-4 mb-2 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm lg:mx-8">
          <Clock className="text-link mt-0.5 size-4 shrink-0" />
          <p>
            {props.paused
              ? "Your profile is paused. You can browse and chat, but you won't show up to anyone new."
              : "Your photos are in review. Swipe away. You'll show up to others as soon as one is approved."}
          </p>
        </div>
      ) : null}

      {view === 'deck' ? (
        <>
          <div className="relative mx-auto min-h-0 w-full max-w-[28rem] flex-1 px-3 pb-3">
            {deck.length > 0 ? (
              <SwipeDeck
                ref={deckRef}
                cards={deck}
                disabled={Boolean(openCard || likeTarget || match || paywall || filtersOpen)}
                onSwiped={(card, action) => void commitSwipe(card, action)}
                getKey={keyFor}
                renderCard={(card, isTop) => (
                  <ProfileSlides
                    card={card}
                    viewer={viewer}
                    interestLabels={interestLabels}
                    styleLabels={styleLabels}
                    mode="deck"
                    index={slideIndex[card.id] ?? 0}
                    onIndexChange={(i) => {
                      if (isTop) setSlideIndex((s) => ({ ...s, [card.id]: i }))
                    }}
                  />
                )}
              />
            ) : (
              <EmptyDeck
                exhausted={exhausted}
                onFilters={() => setFiltersOpen(true)}
                onRetry={() => void loadMore(true)}
              />
            )}
            {top ? (
              <button
                type="button"
                onClick={() => setOpenCard(top)}
                aria-label={`Open ${top.name}'s full profile`}
                className="absolute top-7 right-6 z-30 inline-flex items-center gap-1 rounded-full bg-black/55 py-1.5 pr-2 pl-3 text-xs font-black tracking-wider text-white uppercase backdrop-blur transition hover:bg-black/75"
              >
                Full profile <ChevronUp className="size-4" />
              </button>
            ) : null}
          </div>
          <div className="pb-3">
            <ActionBar
              disabled={!top}
              boostActive={boostActive}
              onPass={() => guardedSwipe('pass')}
              onLike={() => guardedSwipe('like')}
              onSuperlike={() => guardedSwipe('superlike')}
              onRewind={rewind}
              onBoost={boost}
            />
            <QuotaLine ent={ent} boostActive={boostActive} />
          </div>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 lg:px-8">
          {deck.length > 0 ? (
            <ProfileGrid cards={deck} viewer={viewer} onOpen={setOpenCard} />
          ) : (
            <div className="h-[60dvh]">
              <EmptyDeck
                exhausted={exhausted}
                onFilters={() => setFiltersOpen(true)}
                onRetry={() => void loadMore(true)}
              />
            </div>
          )}
          {deck.length > 0 && !exhausted ? (
            <div className="mt-6 flex justify-center">
              <Button variant="outline" onClick={() => void loadMore()}>
                Load more
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <ProfileViewer
        card={openCard}
        viewer={viewer}
        interestLabels={interestLabels}
        styleLabels={styleLabels}
        open={Boolean(openCard)}
        onOpenChange={(o) => (!o ? setOpenCard(null) : undefined)}
        onPass={() => {
          const card = openCard
          setOpenCard(null)
          if (card) void commitSwipe(card, 'pass')
        }}
        onLike={() => {
          const card = openCard
          if (!card) return
          if (ent.likes_left === 0) {
            setPaywall({ reason: 'likes', resetsAt: ent.likes_reset_at })
            return
          }
          setOpenCard(null)
          void commitSwipe(card, 'like')
        }}
        onSuperlike={() => {
          const card = openCard
          if (!card) return
          if (ent.superlikes_left === 0) {
            setPaywall({ reason: 'superlikes', resetsAt: ent.superlikes_reset_at })
            return
          }
          setOpenCard(null)
          void commitSwipe(card, 'superlike')
        }}
        onLikeItem={(target) => openCard && setLikeTarget({ card: openCard, target })}
        onRemoved={() => openCard && removeFromDeck(openCard)}
      />

      <LikeComposer
        open={Boolean(likeTarget)}
        target={likeTarget?.target ?? null}
        name={likeTarget?.card.name ?? ''}
        superlikesLeft={ent.superlikes_left}
        onClose={() => setLikeTarget(null)}
        onSend={sendItemLike}
      />

      <MatchCelebration
        match={match}
        viewer={viewer}
        firstMatch={firstMatch}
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
        onClose={() => setPaywall(null)}
      />

      <FiltersSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        userId={viewer.id}
        prefs={prefs}
        premium={ent.premium}
        unit={viewer.distance_unit}
        interests={interests}
        styles={styles}
        onSaved={(next) => {
          setPrefs(next)
          seen.current.clear()
          setDeck([])
          setExhausted(false)
          void loadMore(true)
        }}
        onUpsell={() => {
          setFiltersOpen(false)
          setPaywall({ reason: 'filters' })
        }}
      />
    </div>
  )
}

function QuotaLine({ ent, boostActive }: { ent: Entitlements; boostActive: boolean }) {
  return (
    <div className="text-muted-foreground mt-2 flex items-center justify-center gap-3 text-xs font-bold">
      {ent.likes_left !== null ? (
        <span>
          {ent.likes_left} {ent.likes_left === 1 ? 'spot' : 'spots'} left today
        </span>
      ) : (
        <span className="text-link">Unlimited spots</span>
      )}
      <span aria-hidden>·</span>
      <span>{ent.superlikes_left} Max Out left</span>
      {boostActive && ent.boost_active_until ? (
        <>
          <span aria-hidden>·</span>
          <span className="text-plate-purple inline-flex items-center gap-1">
            <Rocket className="size-3.5" /> Boosted {formatCountdown(ent.boost_active_until)}
          </span>
        </>
      ) : null}
    </div>
  )
}

function EmptyDeck({
  exhausted,
  onFilters,
  onRetry,
}: {
  exhausted: boolean
  onFilters: () => void
  onRetry: () => void
}) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="border-border flex size-full flex-col items-center justify-center rounded-[2rem] border-2 border-dashed px-8 text-center"
      >
        <EmptyRack />
        <h2 className="font-display mt-6 text-4xl leading-none font-black uppercase">
          {exhausted ? "Gym's empty" : 'Loading plates…'}
        </h2>
        <p className="text-muted-foreground mt-3 max-w-xs">
          {exhausted
            ? "You've seen everyone who fits your filters right now. Widen them, or check back after your next session."
            : 'Finding people who train like you.'}
        </p>
        {exhausted ? (
          <div className="mt-6 flex gap-2">
            <Button onClick={onFilters}>Widen filters</Button>
            <Button variant="outline" onClick={onRetry}>
              Check again
            </Button>
          </div>
        ) : null}
      </motion.div>
    </AnimatePresence>
  )
}

function EmptyRack() {
  return (
    <svg viewBox="0 0 160 90" className="text-foreground/80 w-40" aria-hidden>
      <rect x="20" y="10" width="6" height="80" rx="3" fill="currentColor" opacity="0.5" />
      <rect x="134" y="10" width="6" height="80" rx="3" fill="currentColor" opacity="0.5" />
      <rect x="14" y="30" width="18" height="5" rx="2.5" fill="currentColor" opacity="0.5" />
      <rect x="128" y="30" width="18" height="5" rx="2.5" fill="currentColor" opacity="0.5" />
      <rect x="10" y="24" width="140" height="5" rx="2.5" fill="#D4FF3A" />
      <rect x="22" y="12" width="9" height="29" rx="3" fill="#E5342B" />
      <rect x="129" y="12" width="9" height="29" rx="3" fill="#E5342B" />
    </svg>
  )
}

function useWelcomeToast() {
  const params = useSearchParams()
  const router = useRouter()
  const welcome = params.get('welcome')
  useEffect(() => {
    if (welcome === '1') {
      toast.success("You're in. Go get spotted.", {
        description: 'Swipe right to Spot, left to Rerack, up to Max Out.',
      })
      router.replace('/discover')
    }
  }, [welcome, router])
}
