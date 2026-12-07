import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/config/brand'
import { DATING_PAGES } from '@/config/dating'
import { LEGAL_UPDATED_ISO } from '@/config/legal'
import { GUIDES } from '@/config/guides'

const day = (iso: string) => new Date(`${iso}T00:00:00Z`)

/**
 * Public pages only. Everything behind sign-in is private and kept out of search, and so are invite (`/i/*`) and
 * share (`/s/*`) links, which are noindex.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const legalUpdated = day(LEGAL_UPDATED_ISO)
  const datingUpdated = DATING_PAGES.map((p) => p.updated)
    .sort()
    .at(-1)
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/signup`, changeFrequency: 'monthly', priority: 0.8 },
    {
      url: `${SITE_URL}/dating`,
      ...(datingUpdated ? { lastModified: day(datingUpdated) } : {}),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...DATING_PAGES.map((p) => ({
      url: `${SITE_URL}/dating/${p.slug}`,
      lastModified: day(p.updated),
      changeFrequency: 'monthly' as const,
      priority: p.kind === 'metro' ? 0.7 : 0.6,
    })),
    { url: `${SITE_URL}/safety`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/guides`, changeFrequency: 'weekly', priority: 0.7 },
    ...GUIDES.map((g) => ({
      url: `${SITE_URL}/guides/${g.slug}`,
      lastModified: day(g.updated),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    { url: `${SITE_URL}/guidelines`, lastModified: legalUpdated, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: legalUpdated, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: legalUpdated, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/login`, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
