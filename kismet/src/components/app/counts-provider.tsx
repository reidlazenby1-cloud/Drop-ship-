'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type Counts = { notifications: number; messages: number; likes: number }

type CountsContextValue = Counts & {
  setCounts: (updater: (current: Counts) => Counts) => void
}

const CountsContext = createContext<CountsContextValue | null>(null)

export function CountsProvider({ initial, children }: { initial: Counts; children: React.ReactNode }) {
  const [counts, setState] = useState<Counts>(initial)
  const setCounts = useCallback((updater: (current: Counts) => Counts) => setState(updater), [])
  const value = useMemo(() => ({ ...counts, setCounts }), [counts, setCounts])
  return <CountsContext value={value}>{children}</CountsContext>
}

export function useCounts(): CountsContextValue {
  const ctx = useContext(CountsContext)
  if (ctx) return ctx
  return { notifications: 0, messages: 0, likes: 0, setCounts: () => {} }
}

/** Applies server-fetched counts once they stream in. */
export function CountsSync({ counts }: { counts: Counts }) {
  const { setCounts } = useCounts()
  const { notifications, messages, likes } = counts
  useEffect(() => {
    setCounts(() => ({ notifications, messages, likes }))
  }, [setCounts, notifications, messages, likes])
  return null
}
