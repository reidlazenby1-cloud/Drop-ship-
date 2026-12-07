'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import { SamePageVenn } from '@/components/marketing/same-page-venn'
import { apportionScore, cumulativeScore, partNotes, SCORE_PARTS } from '@/components/marketing/same-page-math'
import { brand } from '@/config/brand'
import { SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseInterestLabel, showcaseScore } from '@/config/showcase'
import { GOALS, scoreTier } from '@/lib/compat'
import { cn } from '@/lib/utils'

const FIRST_STEP_MS = 650
const STEP_MS = 850

/**
 * The hero's signature moment: a Same Page score adding itself up, one part at a time, while the two circles
 * slide together. Every row and number is reserved from the first paint, so the build never moves the page.
 * Reduced motion shows the finished score straight away.
 */
export function ScoreBuild({ className }: { className?: string }) {
  const them = SHOWCASE_PEOPLE[0]!
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const reduce = useReducedMotion()
  const [step, setStep] = useState(0)
  const [run, setRun] = useState(0)

  const { score, points, running, notes } = useMemo(() => {
    const { score } = showcaseScore(SHOWCASE_YOU, them)
    const points = apportionScore(score)
    return {
      score,
      points,
      running: cumulativeScore(points),
      notes: partNotes(SHOWCASE_YOU, them, score, showcaseInterestLabel),
    }
  }, [them])

  useEffect(() => {
    if (reduce) {
      const done = setTimeout(() => setStep(SCORE_PARTS.length), 0)
      return () => clearTimeout(done)
    }
    if (!inView) return
    const timers = [
      setTimeout(() => setStep(0), 0),
      ...SCORE_PARTS.map((_, i) => setTimeout(() => setStep(i + 1), FIRST_STEP_MS + i * STEP_MS)),
    ]
    return () => timers.forEach(clearTimeout)
  }, [inView, reduce, run])

  const done = step >= SCORE_PARTS.length
  const value = step === 0 ? 0 : running[step - 1]!
  const tier = scoreTier(score.total)

  return (
    <div ref={ref} className={cn('glass relative rounded-[2rem] p-5 sm:p-6', className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-brand-300 text-xs font-extrabold tracking-[0.18em] uppercase">{brand.signatureFeature}</p>
        <p className="text-ink-300 text-xs font-semibold">
          You + {them.name}, {them.age} · {GOALS[them.looking_for].emoji} {GOALS[them.looking_for].short}
        </p>
      </div>

      <SamePageVenn
        value={value}
        people={[SHOWCASE_YOU, them]}
        className="text-ink-50 mx-auto mt-2 max-w-[26rem]"
        label={`Two circles, you and ${them.name}, overlapping as the ${brand.signatureFeature} score builds to ${score.total}.`}
      />

      <p className="font-display -mt-1 h-9 text-center text-[1.75rem] leading-9 font-semibold" aria-hidden>
        <span className={cn('transition-opacity duration-500', done ? 'opacity-100' : 'opacity-0')}>{tier.label}</span>
      </p>
      <p className="sr-only" aria-live="polite">
        {done ? `${score.total} out of 100 with ${them.name}: ${tier.label}.` : ''}
      </p>

      <ol className="mt-4 grid gap-2.5" aria-label={`How the ${score.total} adds up`}>
        {SCORE_PARTS.map((part, i) => {
          const lit = step > i
          return (
            <li
              key={part.key}
              className={cn(
                'grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-2xl px-3.5 py-2.5 transition-[opacity,background-color] duration-500',
                lit ? 'bg-white/[0.07] opacity-100' : 'bg-white/[0.03] opacity-45',
              )}
            >
              <div className="min-w-0">
                <p className="text-ink-50 flex items-baseline gap-2 text-sm font-extrabold">
                  {part.label}
                  <span className="text-ink-400 text-[11px] font-bold tabular-nums">{part.weight}%</span>
                </p>
                <p className="text-ink-300 mt-0.5 text-[13px] leading-snug">{notes[part.key]}</p>
              </div>
              <p className="font-display text-brand-300 text-xl leading-none font-semibold tabular-nums">
                +{points[i]}
              </p>
              <span aria-hidden className="col-span-2 mt-2 block h-1 overflow-hidden rounded-full bg-white/10">
                <span
                  className="bg-brand-400 block h-full origin-left rounded-full transition-transform duration-700 ease-out"
                  style={{ transform: `scaleX(${lit ? points[i]! / part.weight : 0})` }}
                />
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-ink-400 text-[11px]">Example profiles. Same math as the app.</p>
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          disabled={!done}
          className="text-ink-200 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3.5 text-xs font-bold transition hover:bg-white/10 disabled:opacity-0"
        >
          <RotateCcw aria-hidden className="size-3.5" /> Replay
        </button>
      </div>
    </div>
  )
}
