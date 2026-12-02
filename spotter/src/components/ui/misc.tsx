import * as React from 'react'
import { cn } from '@/lib/utils'

export function Badge({
  className,
  tone = 'default',
  ...props
}: React.ComponentProps<'span'> & { tone?: 'default' | 'volt' | 'red' | 'muted' | 'outline' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tracking-wide uppercase',
        tone === 'default' && 'bg-foreground text-background',
        tone === 'volt' && 'bg-primary text-primary-foreground',
        tone === 'red' && 'bg-plate-red text-white',
        tone === 'muted' && 'bg-muted text-muted-foreground',
        tone === 'outline' && 'border-border text-foreground border',
        className,
      )}
      {...props}
    />
  )
}

export function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div aria-hidden className={cn('skeleton', className)} {...props} />
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className={cn('bg-foreground/10 h-1.5 w-full overflow-hidden rounded-full', className)}
    >
      <div
        className="bg-primary h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function Separator({ className }: { className?: string }) {
  return <div role="separator" className={cn('bg-border h-px w-full', className)} />
}

/** Toggleable pill used for interests, styles and filters. */
export function Chip({
  selected,
  className,
  children,
  ...props
}: React.ComponentProps<'button'> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-sm font-semibold transition-all duration-150 select-none active:scale-95 disabled:opacity-40',
        selected
          ? 'border-primary bg-primary text-primary-foreground shadow-[0_6px_18px_-8px_rgb(212_255_58/0.7)]'
          : 'border-border bg-card text-foreground hover:border-foreground/30',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
