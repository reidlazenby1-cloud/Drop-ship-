import { Suspense, ViewTransition, type ReactNode } from 'react'

/**
 * Suspense with a handoff: when the data arrives, the skeleton steps aside quickly and the real
 * screen rises in a beat later (React view transitions; see globals.css). Browsers without view
 * transitions just swap instantly.
 */
export function Reveal({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="slide-down" default="none">
          {fallback}
        </ViewTransition>
      }
    >
      <ViewTransition enter="slide-up" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  )
}
