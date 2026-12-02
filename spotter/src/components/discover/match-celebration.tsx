'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { MessageCircle, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { actionsCopy } from '@/config/brand'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { publicPhotoUrl } from '@/lib/photos'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import { syncFacts, syncHeadline } from '@/lib/training'
import { FirstDateSafetyTips } from '@/components/safety/first-date-safety'
import { fire } from '@/lib/client/fire'

const PARTICLES = 34

/** Full-screen "Superset." moment: both photos slam together, chalk dust bursts, then a clear next step. */
export function MatchCelebration({
  match,
  viewer,
  firstMatch,
  onClose,
}: {
  match: { card: ProfileCard; matchId: string } | null
  viewer: ViewerSummary
  firstMatch: boolean
  onClose: () => void
}) {
  const [showSafety, setShowSafety] = useState(false)
  const particles = useMemo(
    () =>
      Array.from({ length: PARTICLES }, (_, i) => {
        const angle = (i / PARTICLES) * Math.PI * 2 + (i % 3) * 0.2
        const distance = 140 + ((i * 37) % 160)
        return {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          size: 6 + ((i * 13) % 10),
          color: i % 4 === 0 ? '#E5342B' : i % 3 === 0 ? '#F7F6F2' : '#D4FF3A',
          delay: (i % 7) * 0.015,
        }
      }),
    [],
  )

  const card = match?.card
  const headline = card
    ? syncHeadline(
        syncFacts(
          { split: viewer.split, window: viewer.train_window, styles: viewer.train_styles },
          { split: card.split, window: card.train_window, styles: card.train_styles },
        ),
      )
    : null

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
          className="bg-iron-950/95 text-iron-50 fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden px-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            aria-hidden
            className="bg-volt-400/20 pointer-events-none absolute top-1/3 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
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
                <ShieldCheck className="text-volt-400 size-10" />
                <h2 className="font-display mt-3 text-5xl leading-[0.9] font-black uppercase">Before you meet</h2>
                <p className="text-iron-300 mt-2">Your first match. Here&apos;s how Spotter people meet up safely:</p>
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
                    className="text-iron-100 hover:bg-white/10"
                    onClick={() => {
                      ackSafety()
                      setShowSafety(false)
                      onClose()
                    }}
                  >
                    Keep swiping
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
                      transition={{ duration: 1.1, delay: 0.45 + p.delay, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ))}
                  <motion.div
                    className="border-iron-950 bg-iron-800 absolute h-48 w-36 overflow-hidden rounded-3xl border-4 shadow-2xl"
                    initial={{ x: -260, rotate: -25, opacity: 0 }}
                    animate={{ x: -58, rotate: -8, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                  >
                    {viewer.thumb_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={viewer.thumb_url} alt="You" className="size-full object-cover" />
                    ) : (
                      <div className="font-display flex size-full items-center justify-center text-5xl font-black">
                        {viewer.name.charAt(0)}
                      </div>
                    )}
                  </motion.div>
                  <motion.div
                    className="border-volt-400 bg-iron-800 absolute h-48 w-36 overflow-hidden rounded-3xl border-4 shadow-2xl"
                    initial={{ x: 260, rotate: 25, opacity: 0 }}
                    animate={{ x: 58, rotate: 8, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={publicPhotoUrl(card.photos[0]?.thumb_path) ?? ''}
                      alt={card.name}
                      className="size-full object-cover"
                    />
                  </motion.div>
                </div>
                <motion.h2
                  className="font-display text-volt-400 mt-6 text-[5.5rem] leading-[0.8] font-black uppercase"
                  initial={{ scale: 2.2, opacity: 0, rotate: -6 }}
                  animate={{ scale: 1, opacity: 1, rotate: -3 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 14, delay: 0.35 }}
                >
                  {actionsCopy.match.title}
                </motion.h2>
                <motion.p
                  className="text-iron-200 mt-4 text-center text-lg"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  You and {card.name} spotted each other.
                  {headline ? <span className="text-volt-400 mt-1 block text-sm font-bold">{headline}</span> : null}
                </motion.p>
                <motion.div
                  className="mt-8 grid w-full gap-2"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.75 }}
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
                  <Button size="lg" variant="ghost" className="text-iron-100 hover:bg-white/10" onClick={onClose}>
                    Keep swiping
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
