import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DatingLinks } from '@/components/marketing/dating/sections'
import { GuideBody, GuideCard } from '@/components/marketing/guides/guide-body'
import { brand, SITE_URL } from '@/config/brand'
import { formatGuideDate, getGuide, GUIDES, readingMinutes } from '@/config/guides'
import { jsonLdScript, pageMetadata } from '@/lib/seo'

// Guides are fully static. Requiring that also makes an unknown slug render completely before the response
// starts, so it gets a real 404 status instead of a streamed not-found inside a 200.
export const ensureStatic = 'navigation'

// The whole page depends on the slug, so there is no URL-independent shell worth showing first. Reading params
// outside Suspense blocks navigation on the prerendered payload, and keeps the 404 status for unknown slugs that a
// Suspense boundary here would turn into a streamed not-found inside a 200.
export const instant = false

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: PageProps<'/guides/[slug]'>): Promise<Metadata> {
  const guide = getGuide((await params).slug)
  if (!guide) return {}
  return pageMetadata({
    title: guide.title,
    description: guide.description,
    path: `/guides/${guide.slug}`,
    article: { published: guide.published, updated: guide.updated },
  })
}

export default async function GuidePage({ params }: PageProps<'/guides/[slug]'>) {
  const guide = getGuide((await params).slug)
  if (!guide) notFound()
  const url = `${SITE_URL}/guides/${guide.slug}`
  const related = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 2)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        datePublished: guide.published,
        dateModified: guide.updated,
        mainEntityOfPage: url,
        url,
        author: { '@type': 'Organization', name: brand.name, url: SITE_URL },
        publisher: {
          '@type': 'Organization',
          name: brand.name,
          url: SITE_URL,
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/icons/icon-512.png` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Guides', item: `${SITE_URL}/guides` },
          { '@type': 'ListItem', position: 2, name: guide.title, item: url },
        ],
      },
    ],
  }

  return (
    <article className="mx-auto max-w-3xl px-5 pt-10 pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <nav aria-label="Breadcrumb">
        <Link
          href="/guides"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm font-bold"
        >
          <ArrowLeft aria-hidden className="size-4" /> All guides
        </Link>
      </nav>

      <header className="mt-8">
        <p className="text-link text-xs font-black tracking-[0.2em] uppercase">{guide.category}</p>
        <h1 className="font-display mt-3 text-[2.6rem] leading-[1.04] font-semibold text-balance sm:text-6xl">
          {guide.title}
        </h1>
        <p className="text-muted-foreground mt-4 text-sm font-semibold">
          {readingMinutes(guide)} min read · Updated{' '}
          <time dateTime={guide.updated}>{formatGuideDate(guide.updated)}</time>
        </p>
        <p className="text-foreground mt-8 text-xl leading-relaxed">{guide.intro}</p>
      </header>

      <div className="mt-12">
        <GuideBody guide={guide} />
      </div>

      <aside className="bg-ink-950 text-ink-50 relative mt-14 overflow-hidden rounded-[2rem] p-7 sm:p-9">
        <div aria-hidden className="bg-brand-600/30 absolute -top-20 -right-16 size-64 rounded-full blur-3xl" />
        <p className="text-brand-300 relative flex items-center gap-2 text-xs font-extrabold tracking-[0.16em] uppercase">
          <Heart aria-hidden className="size-4 fill-current" /> The short version
        </p>
        <p className="relative mt-3 text-lg leading-relaxed">{guide.takeaway}</p>
        <Button asChild size="lg" className="relative mt-6">
          <Link href="/signup">
            Try {brand.name} free <ArrowRight />
          </Link>
        </Button>
      </aside>

      <section aria-labelledby="more-guides" className="mt-16">
        <h2 id="more-guides" className="font-display text-3xl font-semibold">
          Keep reading
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {related.map((g) => (
            <li key={g.slug}>
              <GuideCard guide={g} minutes={readingMinutes(g)} />
            </li>
          ))}
        </ul>
      </section>

      <DatingLinks className="mt-16" />
    </article>
  )
}
