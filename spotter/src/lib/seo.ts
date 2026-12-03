import type { Metadata } from 'next'
import { brand } from '@/config/brand'

/**
 * Metadata for a public page with matching Open Graph and X cards. A page's `openGraph` replaces the root one
 * wholesale, so the shared basics are repeated here. The share image comes from app/opengraph-image.tsx.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string
  description: string
  path: string
}): Metadata {
  const shareTitle = `${title} · ${brand.name}`
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: brand.name, locale: 'en_US', title: shareTitle, description, url: path },
    twitter: { card: 'summary_large_image', title: shareTitle, description },
  }
}
