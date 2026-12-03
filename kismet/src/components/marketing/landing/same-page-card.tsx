import { Heart } from 'lucide-react'
import { brand } from '@/config/brand'
import { GOALS, scoreTier, type CompatScore } from '@/lib/compat'
import type { ShowcasePerson } from '@/config/showcase'
import { cn } from '@/lib/utils'

/** Initial on a gradient disc: stands in for a photo on the website (no stock photos of real people). */
export function ShowcaseAvatar({
  person,
  className,
}: {
  person: { initial: string; tint: string; name: string }
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'font-display flex size-14 shrink-0 items-center justify-center rounded-full text-2xl font-semibold text-white ring-4 ring-[var(--avatar-ring,#120e0f)]',
        className,
      )}
      style={{ backgroundImage: person.tint }}
    >
      {person.initial}
    </span>
  )
}

/** Static score dial (no client JS). */
export function ScoreDial({ value, className }: { value: number; className?: string }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className={cn('relative size-24 shrink-0', className)} role="img" aria-label={`${value}% match`}>
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} stroke="currentColor" strokeOpacity="0.14" strokeWidth="7" fill="none" />
        <circle
          cx="40"
          cy="40"
          r={r}
          stroke="#fb7190"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-display text-3xl font-semibold tabular-nums">{value}</span>
        <span className="text-brand-300 mt-0.5 text-[9px] font-extrabold tracking-widest uppercase">match</span>
      </span>
    </div>
  )
}

export function ScoreBars({ score, className }: { score: CompatScore; className?: string }) {
  const rows = [
    ['Looking for', score.goal],
    ['Lifestyle', score.lifestyle],
    ['Interests', score.interests],
    ['Prompts', score.prompts],
  ] as const
  return (
    <dl className={cn('grid gap-2', className)}>
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[6.25rem_1fr_2rem] items-center gap-3 text-sm">
          <dt className="opacity-70">{label}</dt>
          <dd className="h-2 overflow-hidden rounded-full bg-current/12">
            <span
              className="bg-brand-400 block h-full rounded-full transition-[width] duration-500 ease-out"
              style={{ width: `${value}%` }}
            />
          </dd>
          <dd className="text-right font-extrabold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The hero's example Same Page card: you, them, the score and why. */
export function SamePageCard({
  you,
  them,
  score,
  reasons,
}: {
  you: { initial: string; tint: string; name: string }
  them: ShowcasePerson
  score: CompatScore
  reasons: string[]
}) {
  const tier = scoreTier(score.total)
  return (
    <figure
      aria-label={`Example ${brand.signatureFeature} card: ${score.total} out of 100, ${tier.label}`}
      className="relative rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 shadow-[0_40px_120px_-40px_rgb(225_29_82/0.5)] backdrop-blur sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center [--avatar-ring:#1d1718]">
            <ShowcaseAvatar person={you} />
            <ShowcaseAvatar person={them} className="-ml-4" />
          </div>
          <p className="text-brand-300 mt-4 text-xs font-extrabold tracking-[0.16em] uppercase">
            {brand.signatureFeature}
          </p>
          <p className="font-display mt-1 text-[2.1rem] leading-none font-semibold">{tier.label}</p>
          <p className="text-ink-300 mt-2 text-sm">
            {them.name}, {them.age} · {them.city} ·{' '}
            <span className="whitespace-nowrap">
              {GOALS[them.looking_for].emoji} {GOALS[them.looking_for].short}
            </span>
          </p>
        </div>
        <ScoreDial value={score.total} />
      </div>

      <ScoreBars score={score} className="mt-6" />

      <ul className="mt-5 grid gap-2 rounded-2xl bg-white/[0.06] p-4 text-sm">
        {reasons.slice(0, 4).map((reason) => (
          <li key={reason} className="text-ink-100 flex items-start gap-2">
            <Heart className="text-brand-400 mt-0.5 size-4 shrink-0 fill-current" aria-hidden />
            {reason}
          </li>
        ))}
      </ul>
      <figcaption className="text-ink-400 mt-3 text-[11px]">Example profile for illustration.</figcaption>
    </figure>
  )
}
