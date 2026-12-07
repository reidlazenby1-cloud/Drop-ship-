import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IntentPage } from '@/components/marketing/dating/intent-page'
import { MetroPage, metroFaq } from '@/components/marketing/dating/metro-page'
import { brand } from '@/config/brand'
import { DATING_PAGES, getDatingPage, type DatingPage } from '@/config/dating'
import {
  breadcrumbLd,
  faqLd,
  jsonLdGraph,
  jsonLdScript,
  organizationLd,
  pageMetadata,
  webPageLd,
  websiteLd,
} from '@/lib/seo'

// Every city and intent page is fully static. Requiring that also makes an unknown slug render completely before
// the response starts, so it gets a real 404 status instead of a streamed not-found inside a 200.
export const ensureStatic = 'navigation'

// Same as guides: the whole page depends on the slug, and a Suspense boundary here would turn an unknown slug's
// 404 into a streamed not-found inside a 200.
export const instant = false

export function generateStaticParams() {
  return DATING_PAGES.map((p) => ({ slug: p.slug }))
}

function seo(page: DatingPage) {
  return page.kind === 'metro'
    ? {
        title: `Dating in ${page.label}`,
        description: `Dating in ${page.name} without the guesswork: see what people are looking for and how well you fit before you match. Verified badges, daily picks, free to join.`,
      }
    : { title: page.metaTitle, description: page.description }
}

export async function generateMetadata({ params }: PageProps<'/dating/[slug]'>): Promise<Metadata> {
  const page = getDatingPage((await params).slug)
  if (!page) return {}
  return pageMetadata({ ...seo(page), path: `/dating/${page.slug}`, ownImage: true })
}

export default async function DatingSlugPage({ params }: PageProps<'/dating/[slug]'>) {
  const page = getDatingPage((await params).slug)
  if (!page) notFound()
  const path = `/dating/${page.slug}`
  const { title, description } = seo(page)
  const faq = page.kind === 'metro' ? metroFaq(page) : page.faq
  const jsonLd = jsonLdGraph(
    organizationLd(),
    websiteLd(),
    webPageLd({
      path,
      name: `${title} · ${brand.name}`,
      description,
      updated: page.updated,
      about:
        page.kind === 'metro'
          ? {
              '@type': 'City',
              name: page.name,
              geo: { '@type': 'GeoCoordinates', latitude: page.lat, longitude: page.lng },
              containedInPlace: { '@type': 'State', name: page.state },
            }
          : undefined,
    }),
    breadcrumbLd([
      { name: 'Dating', path: '/dating' },
      { name: page.name, path },
    ]),
    faqLd(faq),
  )

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      {page.kind === 'metro' ? <MetroPage metro={page} /> : <IntentPage intent={page} />}
    </>
  )
}
