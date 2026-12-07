import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/config/brand'

/** Members' pages need a session anyway; keeping crawlers out saves crawl budget for the pages that should rank. */
const PRIVATE = [
  '/api/',
  '/auth/',
  '/admin',
  '/discover',
  '/likes',
  '/matches',
  '/notifications',
  '/onboarding',
  '/premium',
  '/invite',
  '/profile',
  '/settings',
  '/u/',
  '/account-status',
  '/age-restricted',
  '/email/',
]

export default function robots(): MetadataRoute.Robots {
  // Only production gets indexed: previews and staging say no to everything.
  const production = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production'
  return production
    ? { rules: { userAgent: '*', allow: '/', disallow: PRIVATE }, sitemap: `${SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } }
}
