/**
 * Brand + product copy in one place. Rename the product by editing this file
 * (and the email templates in supabase/templates; see the README's "Rename the brand" section).
 */
export const brand = {
  name: 'Kismet',
  premiumName: 'Kismet Plus',
  /** The top tier: priority likes, more daily picks, a weekly boost. */
  selectName: 'Kismet Select',
  tagline: 'Dating without the guesswork.',
  shortPitch: 'See what they want before you match.',
  description:
    'Kismet is the dating app that shows you what someone is looking for, what you have in common and how well you fit, before you match. No mixed signals.',
  signatureFeature: 'Same Page',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@kismet.app',
  safetyEmail: process.env.NEXT_PUBLIC_SAFETY_EMAIL || 'safety@kismet.app',
  legalEntity: process.env.NEXT_PUBLIC_LEGAL_ENTITY || 'Kismet Labs, Inc.',
  themeColor: '#120e0f',
  accent: '#e11d52',
} as const

/** Swipe vocabulary. Left = pass, right = like, up = star (a super like). */
export const actionsCopy = {
  pass: { label: 'Pass', hint: 'Not for me' },
  like: { label: 'Like', hint: "I'm interested" },
  superlike: { label: 'Star', hint: "You'll show up first in their likes" },
  match: { title: "It's kismet.", subtitle: 'You both liked each other.' },
} as const

export const loadingLines = [
  'Consulting the stars…',
  'Shuffling the deck…',
  'Finding your people…',
  'Lining things up…',
  'Fixing our hair…',
  'Warming up the chat…',
] as const

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
