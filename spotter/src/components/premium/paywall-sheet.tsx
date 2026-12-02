'use client'

import Link from 'next/link'
import { Check, Crown } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { formatCountdown } from '@/lib/utils'

export type PaywallReason = 'likes' | 'superlikes' | 'rewind' | 'boost' | 'filters' | 'likes-you'

const COPY: Record<PaywallReason, { title: string; body: string }> = {
  likes: {
    title: "You're out of spots",
    body: 'Free members get 25 likes a day. Recover, hydrate, come back. Or go unlimited.',
  },
  superlikes: { title: 'Out of Max Outs', body: 'Your Max Outs refill daily. Spotter Max gives you 5 a day.' },
  rewind: { title: 'Bad rep? Redo it', body: 'Rewind your last swipe with Spotter Max.' },
  boost: { title: 'Take the pre-workout', body: 'A weekly boost puts you at the front of the line for 30 minutes.' },
  filters: {
    title: 'Train smarter, match sharper',
    body: 'Filter by training time, style, experience and Split Sync score.',
  },
  'likes-you': {
    title: 'See who spotted you',
    body: 'Skip the guessing. See everyone who liked you and match instantly.',
  },
}

export const MAX_PERKS = [
  'See everyone who liked you',
  'Unlimited likes',
  '5 Max Outs a day',
  '1 boost every week',
  'Rewind your last swipe',
  'Advanced Split Sync filters',
]

/** Calm, confident upsell: what you get, what it costs, no countdown timers or guilt. */
export function PaywallSheet({
  open,
  reason,
  resetsAt,
  onClose,
}: {
  open: boolean
  reason: PaywallReason | null
  resetsAt?: string | null
  onClose: () => void
}) {
  const copy = reason ? COPY[reason] : COPY.likes
  return (
    <Sheet open={open} onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <SheetContent className="bg-iron-950 text-iron-50">
        <div className="text-volt-400 flex items-center gap-2">
          <Crown className="size-5" />
          <span className="text-xs font-black tracking-[0.2em] uppercase">{brand.premiumName}</span>
        </div>
        <SheetTitle className="mt-2 text-4xl">{copy.title}</SheetTitle>
        <SheetDescription className="text-iron-300">{copy.body}</SheetDescription>
        {resetsAt && (reason === 'likes' || reason === 'superlikes') ? (
          <p className="mt-3 inline-flex self-start rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
            Free refill in {formatCountdown(resetsAt)}
          </p>
        ) : null}
        <ul className="mt-5 grid gap-2.5">
          {MAX_PERKS.map((perk) => (
            <li key={perk} className="flex items-center gap-3 text-[15px] font-semibold">
              <span className="bg-volt-400 text-iron-950 flex size-6 items-center justify-center rounded-full">
                <Check className="size-4" strokeWidth={3} />
              </span>
              {perk}
            </li>
          ))}
        </ul>
        <Button size="xl" className="mt-6 w-full" asChild>
          <Link href="/premium">See plans</Link>
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="text-iron-400 hover:text-iron-100 mt-3 w-full py-2 text-sm font-semibold"
        >
          Not now
        </button>
      </SheetContent>
    </Sheet>
  )
}
