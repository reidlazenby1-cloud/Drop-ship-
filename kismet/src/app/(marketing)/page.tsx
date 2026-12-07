import type { Metadata } from 'next'
import { Hero } from '@/components/marketing/landing/hero'
import { HowItWorks } from '@/components/marketing/landing/how-it-works'
import { Faq, FinalCta, Marquee, Pricing, SamePageSection } from '@/components/marketing/landing/sections'
import { TrustSection } from '@/components/marketing/landing/trust'
import { brand, SITE_URL } from '@/config/brand'
import { FAQ } from '@/config/faq'
import { faqLd, jsonLdGraph, jsonLdScript, ORGANIZATION_ID, organizationLd, websiteLd } from '@/lib/seo'

export const metadata: Metadata = {
  title: { absolute: `${brand.name}: ${brand.tagline}` },
  description: brand.description,
  alternates: { canonical: '/' },
}

const jsonLd = jsonLdGraph(
  organizationLd(),
  websiteLd(),
  {
    '@type': 'WebApplication',
    name: brand.name,
    url: `${SITE_URL}/`,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires a modern web browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: brand.description,
    publisher: { '@id': ORGANIZATION_ID },
  },
  faqLd(FAQ),
)

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <Hero />
      <Marquee />
      <HowItWorks />
      <SamePageSection />
      <TrustSection />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  )
}
