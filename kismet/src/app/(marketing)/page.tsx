import type { Metadata } from 'next'
import { Hero } from '@/components/marketing/landing/hero'
import {
  Faq,
  FinalCta,
  HowItWorks,
  Marquee,
  Pricing,
  SafetySection,
  SamePageSection,
} from '@/components/marketing/landing/sections'
import { brand, SITE_URL } from '@/config/brand'
import { FAQ } from '@/config/faq'

export const metadata: Metadata = {
  title: { absolute: `${brand.name}: ${brand.tagline}` },
  description: brand.description,
  alternates: { canonical: '/' },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: brand.name,
      legalName: brand.legalEntity,
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
      email: brand.supportEmail,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: brand.name,
      url: SITE_URL,
      description: brand.description,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'WebApplication',
      name: brand.name,
      url: SITE_URL,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires a modern web browser',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: brand.description,
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ],
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Hero />
      <Marquee />
      <HowItWorks />
      <SamePageSection />
      <Pricing />
      <SafetySection />
      <Faq />
      <FinalCta />
    </>
  )
}
