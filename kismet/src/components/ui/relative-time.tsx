'use client'

import { useEffect, useState } from 'react'
import { timeAgo } from '@/lib/utils'

/**
 * "5m", "2h", "3d"... Server and client clocks differ slightly, so the text is allowed to differ at
 * hydration, then it refreshes every minute.
 */
export function RelativeTime({ date, suffix = '', className }: { date: string; suffix?: string; className?: string }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000)
    return () => clearInterval(id)
  }, [])
  const label = timeAgo(date)
  return (
    <time dateTime={date} className={className} suppressHydrationWarning>
      {label === 'now' ? 'now' : `${label}${suffix}`}
    </time>
  )
}
