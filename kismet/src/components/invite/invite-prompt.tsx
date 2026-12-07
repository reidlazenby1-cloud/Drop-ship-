'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { Gift, X } from 'lucide-react'
import { springs } from '@/lib/motion'
import { REFERRAL_RULES, rewardSummary } from '@/config/referrals'
import { cn } from '@/lib/utils'

const COPY = {
  'first-match': {
    title: 'Know someone who’d like it here?',
    body: `Invite a friend: ${rewardSummary(REFERRAL_RULES)} when they finish their profile.`,
  },
  'likes-empty': {
    title: 'More people nearby, more likes',
    body: `Invite friends who are dating too: ${rewardSummary(REFERRAL_RULES)} once they’re set up.`,
  },
} as const

type Variant = keyof typeof COPY

const storageKey = (variant: Variant) => `kismet:invite-prompt:${variant}`
const subscribeNoop = () => () => {}

/** A small, dismissible nudge toward the Invite screen. Dismissal is remembered on this device. */
export function InvitePrompt({ variant, className }: { variant: Variant; className?: string }) {
  // Read the dismissal after hydration so the server and the first client render agree.
  const dismissedBefore = useSyncExternalStore(
    subscribeNoop,
    () => {
      try {
        return window.localStorage.getItem(storageKey(variant)) === '1'
      } catch {
        return false
      }
    },
    () => true,
  )
  const [dismissed, setDismissed] = useState(false)
  const copy = COPY[variant]

  const dismiss = () => {
    setDismissed(true)
    try {
      window.localStorage.setItem(storageKey(variant), '1')
    } catch {
      // Private mode: it just comes back next time.
    }
  }

  return (
    <AnimatePresence initial={false}>
      {dismissedBefore || dismissed ? null : (
        <motion.aside
          key="invite-prompt"
          aria-label="Invite friends"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={springs.smooth}
          className={cn('border-border bg-card relative overflow-hidden rounded-3xl border', className)}
        >
          <Link href="/invite" className="hover:bg-foreground/5 flex items-center gap-3 p-4 pr-12 transition">
            <span className="from-gold/30 to-brand-500/20 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br">
              <Gift className="text-brand-500 size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block font-extrabold">{copy.title}</span>
              <span className="text-muted-foreground block text-sm text-pretty">{copy.body}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss invite suggestion"
            className="text-muted-foreground hover:bg-foreground/8 hover:text-foreground absolute top-2 right-2 inline-flex size-9 items-center justify-center rounded-full"
          >
            <X className="size-4" />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
