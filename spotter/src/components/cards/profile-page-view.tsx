'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Heart, MessageCircle, X, Star } from 'lucide-react'
import { toast } from 'sonner'
import { ProfileSlides, type LikeTarget } from './profile-slides'
import { SafetyMenu } from '@/components/safety/safety-menu'
import { LikeComposer } from '@/components/discover/like-composer'
import { MatchCelebration } from '@/components/discover/match-celebration'
import { PaywallSheet, type PaywallReason } from '@/components/premium/paywall-sheet'
import { Button } from '@/components/ui/button'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import type { Allowances, ProfileCard, SwipeResult, ViewerSummary } from '@/lib/types'
import type { InterestOption } from '@/lib/data/catalog'
import { actionsCopy } from '@/config/brand'

/** Deep-linked profile (from notifications, likes, matches). */
export function ProfilePageView({
  card,
  viewer,
  interests,
  superlikesLeft,
  allowances,
  firstMatch,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  interests: InterestOption[]
  superlikesLeft: number
  allowances: Allowances
  firstMatch: boolean
}) {
  const router = useRouter()
  const [swiped, setSwiped] = useState(card.my_swipe ?? null)
  const [likeTarget, setLikeTarget] = useState<LikeTarget | null>(null)
  const [match, setMatch] = useState<{ card: ProfileCard; matchId: string } | null>(null)
  const [paywall, setPaywall] = useState<PaywallReason | null>(null)
  const interestLabels = useMemo(
    () => Object.fromEntries(interests.map((i) => [i.id, { label: i.label, emoji: i.emoji }])),
    [interests],
  )

  const act = async (
    action: 'pass' | 'like' | 'superlike',
    extra?: { comment?: string; photoId?: string; promptId?: string },
  ) => {
    const { data, error } = await getSupabaseBrowser().rpc('swipe', {
      p_target: card.id,
      p_action: action,
      p_comment: extra?.comment || undefined,
      p_photo_id: extra?.photoId,
      p_prompt_id: extra?.promptId,
    })
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    const result = data as unknown as SwipeResult
    if (result.status === 'limit_reached') {
      setPaywall(result.kind === 'like' ? 'likes' : 'superlikes')
      return
    }
    setSwiped(action)
    if (result.status === 'match') setMatch({ card, matchId: result.match_id })
    else if (action === 'pass') router.back()
    else toast.success(`You liked ${card.name}.`)
  }

  const canAct = !card.is_self && !card.match_id && !swiped

  return (
    <div className="mx-auto flex h-[calc(100dvh-4.5rem-env(safe-area-inset-bottom))] w-full max-w-[30rem] flex-col px-3 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 lg:h-dvh lg:pt-6">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-bold"
        >
          <ArrowLeft className="size-4" /> Back
        </button>
        {!card.is_self ? (
          <SafetyMenu
            userId={card.id}
            name={card.name}
            context={{ source: 'profile', matchId: card.match_id ?? undefined }}
            onRemoved={() => router.replace('/discover')}
            triggerClassName="bg-muted text-foreground hover:bg-foreground/10"
          />
        ) : null}
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[2rem]">
        <ProfileSlides
          card={card}
          viewer={viewer}
          interestLabels={interestLabels}
          mode="full"
          onLikeItem={canAct ? setLikeTarget : undefined}
        />
      </div>
      <div className="flex items-center justify-center gap-4 pt-3">
        {card.match_id ? (
          <Button size="lg" asChild>
            <Link href={`/matches/${card.match_id}`}>
              <MessageCircle /> Message {card.name}
            </Link>
          </Button>
        ) : swiped ? (
          <p className="text-muted-foreground py-3 text-sm font-bold">
            {swiped === 'pass' ? 'You passed on this one.' : `You liked ${card.name}. Fingers crossed.`}
          </p>
        ) : !card.is_self ? (
          <>
            <Button
              variant="outline"
              size="icon"
              className="size-16"
              aria-label={actionsCopy.pass.label}
              onClick={() => act('pass')}
            >
              <X className="size-7" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="text-gold size-14"
              aria-label={actionsCopy.superlike.label}
              onClick={() => act('superlike')}
            >
              <Star className="size-6 fill-current" />
            </Button>
            <Button size="icon" className="size-16" aria-label={actionsCopy.like.label} onClick={() => act('like')}>
              <Heart className="size-7 fill-current" />
            </Button>
          </>
        ) : null}
      </div>
      <LikeComposer
        open={Boolean(likeTarget)}
        target={likeTarget}
        name={card.name}
        superlikesLeft={superlikesLeft}
        onClose={() => setLikeTarget(null)}
        onSend={async ({ comment, superlike }) => {
          const target = likeTarget
          setLikeTarget(null)
          await act(superlike ? 'superlike' : 'like', {
            comment,
            photoId: target?.kind === 'photo' ? target.photo.id : undefined,
            promptId: target?.kind === 'prompt' ? target.prompt.prompt_id : undefined,
          })
        }}
      />
      <MatchCelebration
        match={match}
        viewer={viewer}
        firstMatch={firstMatch}
        interestLabels={interestLabels}
        onClose={() => setMatch(null)}
      />
      <PaywallSheet open={Boolean(paywall)} reason={paywall} allowances={allowances} onClose={() => setPaywall(null)} />
    </div>
  )
}
