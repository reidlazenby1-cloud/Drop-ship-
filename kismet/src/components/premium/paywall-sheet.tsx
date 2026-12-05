'use client'

import Link from 'next/link'
import { Check, Crown } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { formatCountdown } from '@/lib/utils'
import type { Allowances } from '@/lib/types'

export type PaywallReason = 'likes' | 'superlikes' | 'rewind' | 'boost' | 'filters' | 'likes-you' | 'picks'

function copyFor(reason: PaywallReason, a?: Allowances): { title: string; body: string } {
  switch (reason) {
    case 'likes':
      return {
        title: "You're out of likes for today",
        body: a
          ? `Free members get ${a.free_likes} likes a day, and they refill tomorrow. Or go unlimited.`
          : "You've used today's free likes. They refill tomorrow. Or go unlimited.",
      }
    case 'superlikes':
      return {
        title: 'Out of stars',
        body: a
          ? `Stars refill daily. ${brand.premiumName} gives you ${a.max_superlikes} a day.`
          : `Stars refill daily. ${brand.premiumName} gives you more every day.`,
      }
    case 'rewind':
      return { title: 'Swiped too fast?', body: `Rewind your last swipe with ${brand.premiumName}.` }
    case 'boost':
      return { title: 'Get seen first', body: 'A weekly boost puts you at the front of the line for 30 minutes.' }
    case 'filters':
      return {
        title: 'Only see people on your page',
        body: 'Filter by kids, drinking, smoking and minimum match score.',
      }
    case 'likes-you':
      return {
        title: 'See who likes you',
        body: 'Skip the guessing. See everyone who liked you and match instantly.',
      }
    case 'picks':
      return {
        title: 'Unlock all of today’s picks',
        body: 'Your strongest Same Page matches, six every day instead of three. Plus everyone who already likes you.',
      }
  }
}

export function maxPerks(a?: Allowances) {
  return [
    'See everyone who liked you',
    'Unlimited likes',
    a ? `${a.max_superlikes} stars a day` : 'More stars every day',
    '1 boost every week',
    'Rewind your last swipe',
    'Filters for kids, drinking, smoking and match score',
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
      <SheetContent className="bg-ink-950 text-ink-50">
        <div className="text-brand-400 flex items-center gap-2">
          <Crown className="size-5" />
          <span className="text-xs font-black tracking-[0.2em] uppercase">{brand.premiumName}</span>
        </div>
        <SheetTitle className="mt-2 text-4xl">{copy.title}</SheetTitle>
        <SheetDescription className="text-ink-300">{copy.body}</SheetDescription>
        {resetsAt && (reason === 'likes' || reason === 'superlikes') ? (
          <p className="mt-3 inline-flex self-start rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
            Free refill in {formatCountdown(resetsAt)}
          </p>
        ) : null}
        <ul className="mt-5 grid gap-2.5">
          {maxPerks(allowances).map((perk) => (
            <li key={perk} className="flex items-center gap-3 text-[15px] font-semibold">
              <span className="bg-brand-400 text-ink-950 flex size-6 items-center justify-center rounded-full">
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
          className="text-ink-400 hover:text-ink-100 mt-3 w-full py-2 text-sm font-semibold"
        >
          Not now
        </button>
      </SheetContent>
    </Sheet>
  )
}
