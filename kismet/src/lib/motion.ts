/**
 * Motion presets. Every spring in the app comes from here so the whole product moves with one
 * personality: quick to respond, soft to settle, never bouncy for its own sake.
 */
export const springs = {
  /** Taps, toggles and small UI: answers the finger immediately. */
  press: { type: 'spring', stiffness: 600, damping: 22 },
  /** Pills, tabs and indicators sliding between positions. */
  snappy: { type: 'spring', stiffness: 500, damping: 34 },
  /** Sheets, dialogs, banners and panels. */
  sheet: { type: 'spring', stiffness: 380, damping: 34 },
  /** Lists and cards entering the screen. */
  smooth: { type: 'spring', stiffness: 300, damping: 28 },
  /** Hero moments: two things finding each other. */
  gentle: { type: 'spring', stiffness: 170, damping: 20 },
  /** Headlines that land with a little weight. */
  land: { type: 'spring', stiffness: 220, damping: 18 },
  /** Scores and meters filling up. */
  fill: { type: 'spring', stiffness: 60, damping: 16 },
} as const

/** Stagger for list items, capped so long lists don't keep animating. */
export function stagger(index: number, step = 0.04, max = 12) {
  return Math.min(index, max) * step
}

/**
 * A short vibration on phones that support it (Android Chrome; iOS ignores it). Used sparingly: likes,
 * stars and matches. Never throws.
 */
export function haptic(pattern: number | number[] = 10) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern)
  } catch {
    // Unsupported or blocked: no feedback is fine.
  }
}
