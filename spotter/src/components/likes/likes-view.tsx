'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Crown, Heart, Lock, MessageSquareQuote, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { ProfileViewer } from '@/components/cards/profile-viewer'
import { ScoreRing } from '@/components/cards/score-ring'
import { MatchCelebration } from '@/components/discover/match-celebration'
import { PaywallSheet } from '@/components/premium/paywall-sheet'
import { NotificationBell } from '@/components/app/nav'
import { useCounts } from '@/components/app/counts-provider'
import { Button } from '@/components/ui/button'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { publicPhotoUrl } from '@/lib/photos'
import { brand } from '@/config/brand'
import type { Allowances, LikeItem, ProfileCard, SwipeResult, ViewerSummary } from '@/lib/types'
import type { InterestOption, StyleOption } from '@/lib/data/catalog'
import { RelativeTime } from '@/components/ui/relative-time'

type Unlocked = Extract<LikeItem, { locked: false }>

export function LikesView({
  initial,
  premium,
  viewer,
  interests,
  styles,
  firstMatch,
  allowances,
}: {
  initial: LikeItem[]
  premium: boolean
  viewer: ViewerSummary
  interests: InterestOption[]
  styles: StyleOption[]
  firstMatch: boolean
  allowances: Allowances
}) {
  const [items, setItems] = useState(initial)
  const [open, setOpen] = useState<Unlocked | null>(null)
  const [paywall, setPaywall] = useState(false)
  const [match, setMatch] = useState<{ card: ProfileCard; matchId: string } | null>(null)
  const [isFirstMatch, setIsFirstMatch] = useState(firstMatch)
  const { setCounts } = useCounts()
  const interestLabels = useMemo(
    () => Object.fromEntries(interests.map((i) => [i.id, { label: i.label, emoji: i.emoji }])),
    [interests],
  )
  const styleLabels = useMemo(
    () => Object.fromEntries(styles.map((s) => [s.id, { label: s.label, emoji: s.emoji }])),
    [styles],
  )

  const unlocked = items.filter((i): i is Unlocked => !i.locked)
  const locked = items.filter((i) => i.locked)

  const remove = (id: string) => {
    setItems((current) => current.filter((i) => i.locked || i.profile.id !== id))
    setCounts((c) => ({ ...c, likes: Math.max(0, c.likes - 1) }))
  }

  const respond = async (item: Unlocked, action: 'pass' | 'like') => {
    setOpen(null)
    remove(item.profile.id)
    const { data, error } = await getSupabaseBrowser().rpc('swipe', { p_target: item.profile.id, p_action: action })
    if (error) {
      toast.error(friendlyError(error))
      setItems((current) => [item, ...current])
      return
    }
    const result = data as unknown as SwipeResult
    if (result.status === 'match') setMatch({ card: item.profile, matchId: result.match_id })
    if (result.status === 'limit_reached') {
      setItems((current) => [item, ...current])
      setPaywall(true)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-10 lg:px-8 lg:pt-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-4xl leading-none font-black uppercase">Likes you</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {items.length === 0
              ? 'Nobody yet. Give it a day.'
              : `${items.length} ${items.length === 1 ? 'person' : 'people'} spotted you.`}
          </p>
        </div>
        <NotificationBell className="lg:hidden" />
      </header>

      {items.length === 0 ? <EmptyLikes /> : null}

      {unlocked.length > 0 ? (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {unlocked.map((item, i) => {
            const cover = item.profile.photos[0]
            return (
              <motion.li
                key={item.profile.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 10) * 0.04 }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(item)}
                  className="group bg-iron-900 relative block aspect-[4/5] w-full overflow-hidden rounded-3xl text-left text-white"
                >
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={publicPhotoUrl(cover.thumb_path) ?? ''}
                      alt={`${item.profile.name}, ${item.profile.age}`}
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      style={{ backgroundImage: `url(${cover.blur})`, backgroundSize: 'cover' }}
                    />
                  ) : null}
                  {item.action === 'superlike' ? (
                    <span className="bg-plate-red absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase">
                      <Zap className="size-3 fill-current" /> Maxed out
                    </span>
                  ) : null}
                  {item.profile.score ? (
                    <ScoreRing value={item.profile.score.total} size="sm" className="absolute top-2 right-2" />
                  ) : null}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-14">
                    <p className="font-display text-2xl leading-none font-black uppercase">
                      {item.profile.name} <span className="text-white/80">{item.profile.age}</span>
                    </p>
                    {item.comment ? (
                      <p className="text-volt-300 mt-1.5 line-clamp-2 text-xs font-semibold">“{item.comment}”</p>
                    ) : item.liked ? (
                      <p className="mt-1 text-xs font-semibold text-white/75">
                        Liked your {item.liked.kind === 'photo' ? 'photo' : 'prompt'}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs font-semibold text-white/60">
                        <RelativeTime date={item.created_at} suffix=" ago" />
                      </p>
                    )}
                  </div>
                </button>
              </motion.li>
            )
          })}
        </ul>
      ) : null}

      {!premium && locked.length > 0 ? (
        <section className="mt-8">
          <div className="bg-iron-950 text-iron-50 relative overflow-hidden rounded-[2rem] p-6">
            <div aria-hidden className="bg-volt-400/25 absolute -top-16 -right-16 size-56 rounded-full blur-3xl" />
            <div className="text-volt-400 relative flex items-center gap-2">
              <Crown className="size-5" />
              <span className="text-xs font-black tracking-[0.2em] uppercase">{brand.premiumName}</span>
            </div>
            <h2 className="font-display relative mt-2 text-4xl leading-[0.9] font-black uppercase">
              {locked.length} {locked.length === 1 ? 'person is' : 'people are'} waiting on you
            </h2>
            <p className="text-iron-300 relative mt-2">See everyone who liked you and match instantly.</p>
            <Button size="lg" className="relative mt-5" onClick={() => setPaywall(true)}>
              See who spotted you
            </Button>
          </div>
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Hidden likes">
            {locked.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => setPaywall(true)}
                  className="bg-muted relative block aspect-[4/5] w-full overflow-hidden rounded-2xl"
                  aria-label="Locked like. Unlock with Spotter Max"
                >
                  {item.locked && item.blur ? (
                    <span
                      aria-hidden
                      className="absolute inset-0 scale-110 blur-xl"
                      style={{
                        backgroundImage: `url(${item.blur})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                  ) : null}
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur">
                      <Lock className="size-4" />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ProfileViewer
        card={open?.profile ?? null}
        viewer={viewer}
        interestLabels={interestLabels}
        styleLabels={styleLabels}
        open={Boolean(open)}
        onOpenChange={(o) => (!o ? setOpen(null) : undefined)}
        onPass={() => open && void respond(open, 'pass')}
        onLike={() => open && void respond(open, 'like')}
        onRemoved={() => open && remove(open.profile.id)}
        footer={
          open?.comment || open?.liked ? (
            <div className="text-iron-950 absolute inset-x-4 bottom-28 z-40 rounded-2xl bg-white/95 p-3 shadow-xl">
              <p className="text-iron-500 flex items-center gap-1.5 text-xs font-black tracking-wider uppercase">
                <MessageSquareQuote className="size-3.5" />
                {open.liked?.kind === 'prompt'
                  ? `On “${open.liked.prompt}”`
                  : open.liked?.kind === 'photo'
                    ? 'On your photo'
                    : 'Their note'}
              </p>
              {open.comment ? <p className="mt-1 text-base font-bold">{open.comment}</p> : null}
            </div>
          ) : null
        }
      />

      <MatchCelebration
        match={match}
        viewer={viewer}
        firstMatch={isFirstMatch}
        onClose={() => {
          setMatch(null)
          setIsFirstMatch(false)
        }}
      />
      <PaywallSheet open={paywall} reason="likes-you" allowances={allowances} onClose={() => setPaywall(false)} />
    </div>
  )
}

function EmptyLikes() {
  return (
    <div className="border-border mt-10 flex flex-col items-center rounded-[2rem] border-2 border-dashed px-6 py-12 text-center">
      <Heart className="text-muted-foreground size-10" />
      <h2 className="font-display mt-4 text-3xl font-black uppercase">No spots yet</h2>
      <p className="text-muted-foreground mt-2 max-w-sm">
        Profiles with 4+ photos and specific prompt answers get way more likes. Give yours a once-over.
      </p>
      <Button asChild variant="outline" className="mt-5">
        <Link href="/profile/edit">Edit profile</Link>
      </Button>
    </div>
  )
}
