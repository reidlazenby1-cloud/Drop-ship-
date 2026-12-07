'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { Sparkles, Users } from 'lucide-react'
import {
  SIGNAL_PARTS,
  samePageSignal,
  signalShare,
  type AnswerShares,
  type FlowValues,
  type ShareQuestion,
} from './flow-steps'
import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** How each question feeds the Same Page score, in plain words. Mirrors src/lib/compat.ts. */
const HOW_IT_COUNTS: Record<ShareQuestion, string> = {
  looking_for:
    'The biggest part of every Same Page score: 40 of 100 points. The same answer scores in full, one step apart keeps 70%, and it drops from there.',
  kids: 'Half of your lifestyle fit. Wanting kids and not wanting them never line up; open or not sure meets people partway. Skipped, it counts as a coin flip with everyone.',
  drinking:
    'A quarter of your lifestyle fit. The same habit scores in full, one step apart 60%, opposite ends 10%. Skipped, it counts as a coin flip with everyone.',
  smoking:
    'A quarter of your lifestyle fit, scored like drinking: the same habit in full, one step apart 60%, opposite ends 10%. Skipped, it’s a coin flip.',
  interests:
    'A quarter of every score. Two interests in common earn most of it, so pick what you’d actually do on a date.',
}

/**
 * The quiz's micro-feedback: how the question sharpens matches and, once answered, how many members
 * said the same (only when there are enough members for the number to mean something).
 */
export function QuizInsight({
  question,
  answer,
  answerLabel,
  shares,
  id,
}: {
  question: ShareQuestion
  answer: string | null
  answerLabel?: string
  shares: AnswerShares
  id?: string
}) {
  const pct = answer ? shares[question]?.[answer] : undefined
  return (
    <div id={id} className="border-border bg-card/60 rounded-2xl border p-4">
      <p className="flex items-center gap-2 text-xs font-black tracking-widest uppercase">
        <Sparkles className="text-brand-500 size-4" aria-hidden /> How this sharpens your matches
      </p>
      <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{HOW_IT_COUNTS[question]}</p>
      <div aria-live="polite" aria-atomic="true">
        <AnimatePresence initial={false}>
          {pct !== undefined && pct > 0 ? (
            <motion.p
              key={`${question}-${answer}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={springs.smooth}
              className="bg-primary/10 text-foreground mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold"
            >
              <Users className="text-link size-4 shrink-0" aria-hidden />
              {question === 'interests' && answerLabel
                ? `You and ${pct}% of members picked ${answerLabel}.`
                : `You and ${pct}% of members said the same.`}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

/**
 * How much of every Same Page score now comes from real answers instead of the neutral middle used for
 * anything unanswered. Each segment is one part of the score, sized by its weight.
 */
export function SignalMeter({
  values,
  className,
}: {
  values: Pick<FlowValues, 'intentions' | 'interests' | 'prompts'>
  className?: string
}) {
  const signal = samePageSignal(values)
  const reduce = useReducedMotion()
  const count = useSpring(signal, springs.fill)
  useEffect(() => {
    if (reduce) count.jump(signal)
    else count.set(signal)
  }, [signal, reduce, count])
  const shown = useTransform(count, (n) => Math.round(n))

  return (
    <div className={cn('glass rounded-2xl p-4', className)}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-black tracking-widest uppercase">Match signal</p>
          <p className="text-muted-foreground mt-0.5 text-xs">How much of every score your answers decide</p>
        </div>
        <p className="font-display text-3xl leading-none font-semibold tabular-nums" aria-hidden>
          <motion.span>{shown}</motion.span>
          <span className="text-muted-foreground text-base font-normal">/100</span>
        </p>
      </div>
      <div
        role="meter"
        aria-label="Match signal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={signal}
        aria-valuetext={`${signal} of 100 points in every Same Page score come from your answers`}
        className="mt-3 flex gap-1"
      >
        {SIGNAL_PARTS.map((part) => {
          const share = signalShare(part.key, values)
          return (
            <span
              key={part.key}
              title={part.label}
              className="bg-foreground/10 relative h-2 overflow-hidden rounded-full"
              style={{ flexGrow: part.weight, flexBasis: 0 }}
            >
              <motion.span
                className="from-brand-500 to-brand-300 absolute inset-y-0 left-0 rounded-full bg-gradient-to-r"
                initial={false}
                animate={{ width: `${share * 100}%` }}
                transition={springs.fill}
              />
            </span>
          )
        })}
      </div>
      <ul className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold" aria-hidden>
        {SIGNAL_PARTS.map((part) => (
          <li key={part.key} className={cn(signalShare(part.key, values) >= 1 && 'text-foreground')}>
            {part.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
