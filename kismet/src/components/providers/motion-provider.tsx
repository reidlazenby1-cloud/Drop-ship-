'use client'

import { MotionConfig } from 'motion/react'

/**
 * Honors the system "reduce motion" setting for every Motion animation below it: movement (slides,
 * scales, springs, shared-element transitions) is skipped and only fades remain. CSS animations and
 * view transitions follow the same setting in globals.css.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
