'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { Flag, ShieldAlert } from 'lucide-react'
import { RISK_COPY, type RiskFlag } from '@/lib/safety/detectors'
import { springs } from '@/lib/motion'

/**
 * Under a received message the database flagged (contact details, money, crypto, links), or one that
 * reads as hurtful: a calm note with safety tips and a one-tap way into the report flow.
 */
export function MessageSafetyNote({
  flags,
  offensive,
  onReport,
}: {
  flags: RiskFlag[]
  offensive: boolean
  onReport: () => void
}) {
  if (!flags.length && !offensive) return null
  const bother = (
    <button
      type="button"
      onClick={onReport}
      className="text-muted-foreground hover:text-foreground inline-flex min-h-8 items-center gap-1 text-xs font-bold underline-offset-2 hover:underline"
    >
      <Flag className="size-3.5" aria-hidden /> Does this bother you?
    </button>
  )

  if (!flags.length) {
    return <div className="mt-1 ml-1 self-start">{bother}</div>
  }

  const first = RISK_COPY[flags[0]!]
  return (
    <motion.aside
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springs.gentle}
      aria-label="Be careful"
      data-testid="risk-note"
      className="border-gold/40 bg-gold/8 mt-1.5 max-w-[78%] self-start rounded-2xl border px-3.5 py-2.5"
    >
      <p className="flex items-center gap-1.5 text-sm font-extrabold">
        <ShieldAlert
          className="size-4 shrink-0 text-[color-mix(in_oklab,var(--color-gold)_70%,var(--foreground))]"
          aria-hidden
        />
        Be careful
        <span className="text-muted-foreground truncate text-xs font-semibold">
          · {flags.map((f) => RISK_COPY[f].label).join(' · ')}
        </span>
      </p>
      <p className="text-muted-foreground mt-1 text-[13px] leading-snug">{first.tip}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link
          href="/safety#online"
          className="text-link inline-flex min-h-8 items-center text-xs font-bold underline-offset-2 hover:underline"
        >
          Safety tips
        </Link>
        {bother}
      </div>
    </motion.aside>
  )
}
