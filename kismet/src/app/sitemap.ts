import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/config/brand'
import { LEGAL_UPDATED_ISO } from '@/config/legal'
import { GUIDES } from '@/config/guides'

/** Public pages only. Everything behind sign-in is private and kept out of search. */
export default function sitemap(): MetadataRoute.Sitemap {
  const legalUpdated = new Date(`${LEGAL_UPDATED_ISO}T00:00:00Z`)
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/signup`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/safety`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/guides`, changeFrequency: 'weekly', priority: 0.7 },
    ...GUIDES.map((g) => ({
      url: `${SITE_URL}/guides/${g.slug}`,
      lastModified: new Date(`${g.updated}T00:00:00Z`),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    { url: `${SITE_URL}/guidelines`, lastModified: legalUpdated, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: legalUpdated, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: legalUpdated, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/login`, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
