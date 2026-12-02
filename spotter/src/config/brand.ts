/**
 * Brand + product copy in one place. Rename the product by editing this file
 * (and the email templates in supabase/templates).
 */
export const brand = {
  name: 'Spotter',
  premiumName: 'Spotter Max',
  tagline: 'Dating for people who lift.',
  shortPitch: 'Match by training split, not just looks.',
  description:
    'Spotter is the dating app for gym people. Split Sync matches you on how you actually train: same leg day, same 6am crew, same rest day for date night.',
  signatureFeature: 'Split Sync',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@spotter.app',
  safetyEmail: process.env.NEXT_PUBLIC_SAFETY_EMAIL || 'safety@spotter.app',
  legalEntity: process.env.NEXT_PUBLIC_LEGAL_ENTITY || 'Spotter Labs, Inc.',
  themeColor: '#0b0b0c',
  volt: '#d4ff3a',
} as const

/** Swipe vocabulary. Left = pass, right = like, up = super like. */
export const actionsCopy = {
  pass: { label: 'Rerack', hint: 'Not my weight class' },
  like: { label: 'Spot', hint: "I'd spot you" },
  superlike: { label: 'Max Out', hint: "They'll know you went all in" },
  match: { title: 'Superset.', subtitle: 'You both spotted each other.' },
} as const

export const loadingLines = [
  'Chalking up…',
  'Loading plates…',
  'Racking the bar…',
  'Finding your spotter…',
  'Warming up…',
  'Adjusting the bench…',
] as const

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
