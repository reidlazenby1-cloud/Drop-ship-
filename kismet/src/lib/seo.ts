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
  article,
}: {
  title: string
  description: string
  path: string
  /** For guides: marks the page as an article with its dates. */
  article?: { published: string; updated: string }
}): Metadata {
  const shareTitle = `${title} · ${brand.name}`
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: article
      ? {
          type: 'article',
          siteName: brand.name,
          locale: 'en_US',
          title: shareTitle,
          description,
          url: path,
          publishedTime: article.published,
          modifiedTime: article.updated,
        }
      : { type: 'website', siteName: brand.name, locale: 'en_US', title: shareTitle, description, url: path },
    twitter: { card: 'summary_large_image', title: shareTitle, description },
  }
}

/** Serializes JSON-LD for a <script> tag (escapes `<` so content can never close the tag). */
export function jsonLdScript(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') }
}
