'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { Heart, MessageCircle, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { actionsCopy, brand } from '@/config/brand'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { publicPhotoUrl } from '@/lib/photos'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import { matchReasons } from '@/lib/compat'
import { FirstDateSafetyTips } from '@/components/safety/first-date-safety'
import { fire } from '@/lib/client/fire'
import { haptic, springs } from '@/lib/motion'

const PARTICLES = 30
/** The overlap of two 80px circles whose centers sit 104px apart (the photos below), centered on 0,0. */
const LENS = 'M0,-60.8 A80,80 0 0 1 0,60.8 A80,80 0 0 1 0,-60.8Z'
const COLORS = ['#fb7190', '#f5b70a', '#fbf8f6', '#e11d52']

/**
 * Full-screen "It's kismet." moment. The two photos slide in as circles and overlap like the logo mark,
 * a soft burst of confetti, the strongest reason you fit, then one clear next step.
 */
export function MatchCelebration({
  match,
  viewer,
  firstMatch,
  interestLabels,
  onClose,
}: {
  match: { card: ProfileCard; matchId: string } | null
  viewer: ViewerSummary
  firstMatch: boolean
  interestLabels?: Record<string, { label: string }>
  onClose: () => void
}) {
  const [showSafety, setShowSafety] = useState(false)
  const particles = useMemo(
    () =>
      Array.from({ length: PARTICLES }, (_, i) => {
        const angle = (i / PARTICLES) * Math.PI * 2 + (i % 3) * 0.2
        const distance = 130 + ((i * 37) % 150)
        return {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          size: 5 + ((i * 13) % 9),
          color: COLORS[i % COLORS.length]!,
          delay: (i % 7) * 0.015,
        }
      }),
    [],
  )

  const card = match?.card
  const reason =
    card?.score != null
      ? matchReasons(viewer, card, card.score, (id) => interestLabels?.[id]?.label ?? id.replace(/_/g, ' '))[0]
      : undefined

  const matchId = match?.matchId
  useEffect(() => {
    if (matchId) haptic([15, 70, 30])
  }, [matchId])

  const ackSafety = () => {
    fire(getSupabaseBrowser().rpc('ack_first_match_safety'))
  }

  return (
    <AnimatePresence>
      {match && card ? (
        <motion.div
          key={match.matchId}
          role="dialog"
          aria-modal="true"
          aria-label={`You matched with ${card.name}`}
          className="bg-ink-950/95 text-ink-50 fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden px-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            aria-hidden
            className="bg-brand-600/25 pointer-events-none absolute top-1/3 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          />

          <AnimatePresence mode="wait">
            {showSafety ? (
              <motion.div
                key="safety"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="relative w-full max-w-md"
              >
                <ShieldCheck className="text-brand-400 size-10" />
                <h2 className="font-display mt-3 text-[2.75rem] leading-[1.02] font-semibold">Before you meet</h2>
                <p className="text-ink-300 mt-2">
                  Your first match. Here&apos;s how people on {brand.name} meet up safely:
                </p>
                <FirstDateSafetyTips className="mt-5" />
                <div className="mt-6 grid gap-2">
                  <Button size="lg" asChild onClick={ackSafety}>
                    <Link href={`/matches/${match.matchId}`}>
                      <MessageCircle /> Got it, send a message
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="ghost"
                    className="text-ink-100 hover:bg-white/10"
                    onClick={() => {
                      ackSafety()
                      setShowSafety(false)
                      onClose()
                    }}
                  >
                    Keep browsing
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="celebrate"
                exit={{ opacity: 0, scale: 0.96 }}
                className="relative flex w-full max-w-md flex-col items-center"
              >
                <div className="relative flex h-56 w-full items-center justify-center">
                  {particles.map((p, i) => (
                    <motion.span
                      key={i}
                      aria-hidden
                      className="absolute rounded-full"
                      style={{ width: p.size, height: p.size, backgroundColor: p.color }}
                      initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                      animate={{ x: p.x, y: p.y, opacity: [0, 1, 0], scale: [0.4, 1, 0.6] }}
                      transition={{ duration: 1.2, delay: 0.5 + p.delay, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ))}
                  <motion.div
                    className="bg-ink-800 absolute size-40 overflow-hidden rounded-full border-4 border-white shadow-2xl"
                    initial={{ x: -220, opacity: 0 }}
                    animate={{ x: -52, opacity: 1 }}
                    transition={{ ...springs.gentle, delay: 0.1 }}
                  >
                    {viewer.thumb_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={viewer.thumb_url} alt="You" className="size-full object-cover" />
                    ) : (
                      <div className="font-display flex size-full items-center justify-center text-5xl font-semibold">
                        {viewer.name.charAt(0)}
                      </div>
                    )}
                  </motion.div>
                  <motion.div
                    className="border-brand-500 bg-ink-800 absolute size-40 overflow-hidden rounded-full border-4 shadow-2xl"
                    initial={{ x: 220, opacity: 0 }}
                    animate={{ x: 52, opacity: 1 }}
                    transition={{ ...springs.gentle, delay: 0.1 }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={publicPhotoUrl(card.photos[0]?.thumb_path) ?? ''}
                      alt={card.name}
                      className="size-full object-cover"
                    />
                  </motion.div>
                  {/* Where the circles overlap: the Same Page lens, like the logo. */}
                  <motion.span
                    aria-hidden
                    className="border-brand-300/70 absolute size-40 rounded-full border-2"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.4, 2.4], opacity: [0, 0.8, 0] }}
                    transition={{ duration: 1.3, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <motion.svg
                    aria-hidden
                    viewBox="-80 -80 160 160"
                    className="absolute size-40 overflow-visible"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ ...springs.land, delay: 0.42 }}
                  >
                    <defs>
                      <radialGradient id="match-lens" cx="50%" cy="38%" r="70%">
                        <stop offset="0%" stopColor="var(--color-brand-300)" />
                        <stop offset="60%" stopColor="var(--color-brand-500)" />
                        <stop offset="100%" stopColor="var(--color-brand-700)" />
                      </radialGradient>
                      <filter id="match-glow" x="-100%" y="-50%" width="300%" height="200%">
                        <feGaussianBlur stdDeviation="9" />
                      </filter>
                    </defs>
                    <path d={LENS} fill="var(--color-brand-500)" filter="url(#match-glow)" opacity={0.9} />
                    <path d={LENS} fill="url(#match-lens)" opacity={0.92} stroke="white" strokeWidth={3} />
                  </motion.svg>
                  <motion.span
                    className="absolute flex flex-col items-center leading-none text-white drop-shadow"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ ...springs.land, delay: 0.55 }}
                  >
                    {card.score ? (
                      <>
                        <span className="font-display text-[1.7rem] font-semibold tabular-nums">
                          {card.score.total}
                        </span>
                        <span className="sr-only">% match</span>
                      </>
                    ) : (
                      <Heart className="size-6 fill-current" aria-hidden />
                    )}
                  </motion.span>
                </div>
                <h2 className="font-display mt-6 text-center text-[3.75rem] leading-none font-semibold">
                  {actionsCopy.match.title.split(' ').map((word, i) => (
                    <Fragment key={i}>
                      {i > 0 ? ' ' : null}
                      <motion.span
                        className="inline-block"
                        initial={{ y: 22, opacity: 0, filter: 'blur(6px)' }}
                        animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                        transition={{ ...springs.land, delay: 0.45 + i * 0.09 }}
                      >
                        {word}
                      </motion.span>
                    </Fragment>
                  ))}
                </h2>
                <motion.p
                  className="text-ink-200 mt-3 text-center text-lg"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  You and {card.name} liked each other.
                </motion.p>
                {reason ? (
                  <motion.p
                    className="text-brand-200 mt-3 rounded-full bg-white/10 px-4 py-1.5 text-center text-sm font-bold"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                  >
                    {reason}
                  </motion.p>
                ) : null}
                <motion.div
                  className="mt-8 grid w-full gap-2"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  {firstMatch ? (
                    <Button size="xl" onClick={() => setShowSafety(true)}>
                      <MessageCircle /> Send a message
                    </Button>
                  ) : (
                    <Button size="xl" asChild>
                      <Link href={`/matches/${match.matchId}`}>
                        <MessageCircle /> Send a message
                      </Link>
                    </Button>
                  )}
                  <Button size="lg" variant="ghost" className="text-ink-100 hover:bg-white/10" onClick={onClose}>
                    Keep browsing
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
