import type { Metadata } from 'next'
import { brand, SITE_URL } from '@/config/brand'

/** Alt text of the default share card (src/lib/share-image.tsx, served at /opengraph-image and /twitter-image). */
export const SHARE_IMAGE_ALT = `${brand.name}: ${brand.tagline} A ${brand.signatureFeature} card showing a 92% match and the reasons behind it.`

/**
 * The default share card, spelled out. A page that sets `openGraph` replaces the root one wholesale, and with it
 * the root's file-based image, so every page built here names the card explicitly, unless the route has its own
 * image files (`ownImage`).
 */
const DEFAULT_IMAGES = {
  openGraph: [{ url: '/opengraph-image', width: 1200, height: 630, alt: SHARE_IMAGE_ALT, type: 'image/png' }],
  twitter: [{ url: '/twitter-image', width: 1200, height: 630, alt: SHARE_IMAGE_ALT }],
}

/** Robots value for pages that must stay out of search (share and invite pages, one-off confirmations). */
export const NOINDEX: NonNullable<Metadata['robots']> = { index: false, follow: true }

/**
 * Metadata for a public page with matching Open Graph and X cards. A page's `openGraph` replaces the root one
 * wholesale, so the shared basics (and the share image) are repeated here.
 */
export function pageMetadata({
  title,
  description,
  path,
  article,
  absoluteTitle,
  noindex,
  ownImage,
}: {
  title: string
  description: string
  path: string
  /** For guides: marks the page as an article with its dates. */
  article?: { published: string; updated: string }
  /** Use the title as-is, without the " · Kismet" suffix (when it already says the brand). */
  absoluteTitle?: boolean
  /** Keep the page out of search while still giving it proper share cards. */
  noindex?: boolean
  /**
   * The route has its own opengraph-image and twitter-image files. Leaves `images` out so those files fill it in:
   * an explicit `images` array would replace them.
   */
  ownImage?: boolean
}): Metadata {
  const images = ownImage ? undefined : DEFAULT_IMAGES
  const shareTitle = absoluteTitle ? title : `${title} · ${brand.name}`
  const base = { siteName: brand.name, locale: 'en_US', title: shareTitle, description, url: path }
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    ...(noindex ? { robots: NOINDEX } : {}),
    openGraph: article
      ? {
          ...base,
          type: 'article',
          publishedTime: article.published,
          modifiedTime: article.updated,
          ...(images ? { images: images.openGraph } : {}),
        }
      : { ...base, type: 'website', ...(images ? { images: images.openGraph } : {}) },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description,
      ...(images ? { images: images.twitter } : {}),
    },
  }
}

/** Serializes JSON-LD for a <script> tag (escapes `<` so content can never close the tag). */
export function jsonLdScript(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') }
}

/** An absolute URL on this site, for structured data (which needs absolute URLs). */
export function absoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export const ORGANIZATION_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

/** The company, once, referenced by @id from everything else. */
export function organizationLd() {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: brand.name,
    legalName: brand.legalEntity,
    url: `${SITE_URL}/`,
    logo: { '@type': 'ImageObject', url: absoluteUrl('/icons/icon-512.png'), width: 512, height: 512 },
    email: brand.supportEmail,
  }
}

export function websiteLd() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: brand.name,
    url: `${SITE_URL}/`,
    description: brand.description,
    inLanguage: 'en-US',
    publisher: { '@id': ORGANIZATION_ID },
  }
}

/** Breadcrumbs from the home page down. The last item is the current page. */
export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

/** FAQPage, only for questions and answers that are visible on the page. Answers must be plain text. */
export function faqLd(items: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}

/** The page itself, tied to the site and its breadcrumbs. */
export function webPageLd({
  path,
  name,
  description,
  updated,
  type = 'WebPage',
  about,
}: {
  path: string
  name: string
  description: string
  updated?: string
  type?: 'WebPage' | 'CollectionPage'
  /** What the page is about, e.g. a City node for local pages. */
  about?: object
}) {
  const url = absoluteUrl(path)
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: 'en-US',
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORGANIZATION_ID },
    ...(updated ? { dateModified: updated } : {}),
    ...(about ? { about } : {}),
  }
}

/** One JSON-LD document holding several connected nodes. */
export function jsonLdGraph(...nodes: object[]) {
  return { '@context': 'https://schema.org', '@graph': nodes }
}
