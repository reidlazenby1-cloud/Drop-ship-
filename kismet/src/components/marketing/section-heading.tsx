import { cn } from '@/lib/utils'

/**
 * The website's one section heading: a small eyebrow, a Fraunces headline on a fixed scale and an optional
 * intro. Every marketing section uses it, so the page keeps one typographic rhythm.
 */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  id,
  align = 'start',
  tone = 'default',
  className,
}: {
  eyebrow: string
  title: React.ReactNode
  intro?: React.ReactNode
  /** Id for the heading, so the section can be labelled by it. */
  id?: string
  align?: 'start' | 'center'
  /** `inverse` on the dark ink panels. */
  tone?: 'default' | 'inverse'
  className?: string
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      <p
        className={cn(
          'text-xs font-extrabold tracking-[0.18em] uppercase',
          tone === 'inverse' ? 'text-brand-300' : 'text-link',
        )}
      >
        {eyebrow}
      </p>
      <h2
        id={id}
        className="font-display mt-4 text-[clamp(2.5rem,7vw,3.75rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-balance"
      >
        {title}
      </h2>
      {intro ? (
        <p
          className={cn(
            'mt-5 text-lg leading-relaxed text-pretty',
            tone === 'inverse' ? 'text-ink-300' : 'text-muted-foreground',
          )}
        >
          {intro}
        </p>
      ) : null}
    </div>
  )
}
