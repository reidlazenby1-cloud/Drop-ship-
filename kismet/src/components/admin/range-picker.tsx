'use client'

import { useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'

const PRESETS = [7, 30, 90] as const

/** Date range first, presets as one row above everything it scopes. Refetch keeps the frame (dims, no skeleton). */
export function RangePicker({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const params = useSearchParams()
  const days = Number(params.get('days') ?? 30)
  const [pending, startTransition] = useTransition()
  return (
    <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date range">
        {PRESETS.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={days === d}
            onClick={() => startTransition(() => router.replace(`/admin?days=${d}`, { scroll: false }))}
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
