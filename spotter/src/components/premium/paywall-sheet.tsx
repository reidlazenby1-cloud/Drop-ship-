'use client'

import Link from 'next/link'
import { Check, Crown } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { formatCountdown } from '@/lib/utils'
import type { Allowances } from '@/lib/types'

export type PaywallReason = 'likes' | 'superlikes' | 'rewind' | 'boost' | 'filters' | 'likes-you'

function copyFor(reason: PaywallReason, a?: Allowances): { title: string; body: string } {
  switch (reason) {
    case 'likes':
      return {
        title: "You're out of spots",
        body: a
          ? `Free members get ${a.free_likes} spots a day. Recover, hydrate, come back. Or go unlimited.`
          : "You've used today's free spots. Recover, hydrate, come back. Or go unlimited.",
      }
    case 'superlikes':
      return {
        title: 'Out of Max Outs',
        body: a
          ? `Your Max Outs refill daily. ${brand.premiumName} gives you ${a.max_superlikes} a day.`
          : `Your Max Outs refill daily. ${brand.premiumName} gives you more every day.`,
      }
    case 'rewind':
      return { title: 'Bad rep? Redo it', body: `Rewind your last swipe with ${brand.premiumName}.` }
    case 'boost':
      return { title: 'Take the pre-workout', body: 'A weekly boost puts you at the front of the line for 30 minutes.' }
    case 'filters':
      return {
        title: 'Train smarter, match sharper',
        body: 'Filter by training time, style, experience and Split Sync score.',
      }
    case 'likes-you':
      return {
        title: 'See who spotted you',
        body: 'Skip the guessing. See everyone who liked you and match instantly.',
      }
  }
}

export function maxPerks(a?: Allowances) {
  return [
    'See everyone who liked you',
    'Unlimited likes',
    a ? `${a.max_superlikes} Max Outs a day` : 'More Max Outs every day',
    '1 boost every week',
    'Rewind your last swipe',
    'Advanced Split Sync filters',
  ]
}

/** Calm, confident upsell: what you get, what it costs, no countdown timers or guilt. */
export function PaywallSheet({
  open,
  reason,
  resetsAt,
  allowances,
  onClose,
}: {
  open: boolean
  reason: PaywallReason | null
  resetsAt?: string | null
  allowances?: Allowances
  onClose: () => void
}) {
  const copy = copyFor(reason ?? 'likes', allowances)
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
          {maxPerks(allowances).map((perk) => (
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
