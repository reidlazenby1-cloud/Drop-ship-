import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/config/brand'

/**
 * Members' pages need a session anyway; keeping crawlers out saves crawl budget for the pages that should rank.
 *
 * Invite (`/i/*`) and share (`/s/*`) links are deliberately NOT listed: link-preview bots and crawlers must be able
 * to fetch them to read their share cards and their `noindex` (page metadata plus an `X-Robots-Tag` header set in
 * next.config.ts). A robots.txt block would hide the noindex and could still let the bare URL be indexed.
 */
const PRIVATE_PATHS = [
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
  '/today',
  '/verify',
  '/u/',
  '/account-status',
  '/age-restricted',
  '/email/',
]

export default function robots(): MetadataRoute.Robots {
  // Only production gets indexed: previews and staging say no to everything.
  const production = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production'
  return production
    ? { rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS }, sitemap: `${SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } }
}
