'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { buildDraft, sessionDraftKey, type DraftValues, type FlowDraft } from './draft'
import type { StepId } from './flow-steps'

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline'

/** Typing settles for this long before the draft goes to the server. Step changes go straight away. */
const DEBOUNCE_MS = 700

type Pending = { step: StepId; furthest: StepId; draft: FlowDraft }

/**
 * Keeps onboarding progress safe as the member goes:
 * - every change is written to this tab's sessionStorage immediately (a refresh restores it exactly);
 * - the step, the furthest step and the draft go to the server, debounced while typing and immediately on
 *   a step change, and again when the tab is hidden or closed;
 * - a failed save is retried when the connection comes back or on the next change.
 */
export function useProgressSync({
  userId,
  step,
  furthest,
  values,
  enabled,
}: {
  userId: string
  step: StepId
  furthest: StepId
  values: DraftValues
  enabled: boolean
}) {
  const [status, setStatus] = useState<SyncStatus>('idle')
  const pending = useRef<Pending | null>(null)
  const inFlight = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const enabledRef = useRef(enabled)
  const lastStep = useRef<StepId | null>(null)

  useEffect(() => {
    enabledRef.current = enabled
  }, [enabled])

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    if (inFlight.current) return
    inFlight.current = true
    try {
      // Drain: anything written while a save was in flight goes out right after it.
      while (pending.current && enabledRef.current) {
        const job = pending.current
        pending.current = null
        setStatus('saving')
        const { error } = await getSupabaseBrowser().rpc('save_onboarding_progress', {
          p_step: job.step,
          p_furthest: job.furthest,
          p_draft: job.draft,
        })
        if (error) {
          // Keep the newest unsent copy for the retry (online again, the tab hidden, or the next change).
          pending.current ??= job
          setStatus('offline')
          return
        }
        if (!pending.current) setStatus('saved')
      }
    } finally {
      inFlight.current = false
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    const draft = buildDraft(values, step, Date.now())
    try {
      sessionStorage.setItem(sessionDraftKey(userId), JSON.stringify(draft))
    } catch {
      // Private mode or a full quota: the server copy still has it.
    }
    pending.current = { step, furthest, draft }
    const stepChanged = lastStep.current !== step
    lastStep.current = step
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush(), stepChanged ? 0 : DEBOUNCE_MS)
  }, [enabled, values, step, furthest, userId, flush])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush()
    }
    const onPageHide = () => void flush()
    const onOnline = () => void flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('online', onOnline)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [flush])

  /** Stop syncing and forget the local copy (the profile is complete). */
  const finish = useCallback(() => {
    enabledRef.current = false
    pending.current = null
    if (timer.current) clearTimeout(timer.current)
    try {
      sessionStorage.removeItem(sessionDraftKey(userId))
    } catch {
      // Nothing to clear.
    }
  }, [userId])

  return { status, flush, finish }
}

/** Reads this tab's copy of the draft, if any. */
export function readSessionDraft(userId: string): unknown {
  try {
    const raw = sessionStorage.getItem(sessionDraftKey(userId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
