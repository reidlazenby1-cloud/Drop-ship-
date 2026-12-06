import { cn } from '@/lib/utils'

/**
 * The logo's two circles as an illustration for loading and empty states (no client JS; pure CSS).
 * - `loading`: the circles drift into each other and apart, and the overlap lights up as they meet.
 * - `waiting`: apart, the second one dashed and slowly turning, someone still on their way.
 */
export function VennMark({ state, className }: { state: 'loading' | 'waiting'; className?: string }) {
  const waiting = state === 'waiting'
  return (
    <svg viewBox="0 0 160 90" className={cn('w-40 overflow-visible', className)} aria-hidden>
      <circle
        cx="56"
        cy="45"
        r="32"
        strokeWidth="4"
        className={cn(
          'fill-foreground/[0.06] stroke-foreground/30 [transform-box:fill-box]',
          !waiting && 'animate-venn-l',
        )}
      />
      <circle
        cx="104"
        cy="45"
        r="32"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={waiting ? '7 9' : undefined}
        className={cn(
          'stroke-brand-500 [transform-box:fill-box]',
          waiting ? 'animate-dash fill-none' : 'animate-venn-r fill-brand-500/25',
        )}
      />
    </svg>
  )
}

/** A centered branded loader for full-screen and section fallbacks. */
export function KismetLoader({ label = 'Loading', className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex flex-col items-center justify-center gap-4', className)}>
      <VennMark state="loading" className="w-24" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
