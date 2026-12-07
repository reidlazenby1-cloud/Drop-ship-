'use client'

import { useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'

/** Date range first, presets as one row above everything it scopes. Refetch keeps the frame (dims, no skeleton). */
export function RangePicker({
  children,
  presets = [7, 30, 90],
  defaultDays = 30,
}: {
  children: React.ReactNode
  presets?: readonly number[]
  defaultDays?: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const requested = Number(params.get('days') ?? defaultDays)
  const days = presets.includes(requested) ? requested : defaultDays
  const [pending, startTransition] = useTransition()
  return (
    <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date range">
        {presets.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={days === d}
            onClick={() => startTransition(() => router.replace(`${pathname}?days=${d}`, { scroll: false }))}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-bold transition',
              days === d
                ? 'border-foreground bg-foreground text-background'
                : 'border-border hover:border-foreground/40',
            )}
          >
            Last {d} days
          </button>
        ))}
      </div>
      <div className={cn('transition-opacity', pending && 'pointer-events-none opacity-50')}>{children}</div>
    </>
  )
}
