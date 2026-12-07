import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DatingLinks } from '@/components/marketing/dating/sections'
import { GuideCard } from '@/components/marketing/guides/guide-body'
import { brand, SITE_URL } from '@/config/brand'
import { GUIDES, readingMinutes } from '@/config/guides'
import { jsonLdScript, pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Dating guides',
  description:
    'Practical dating advice: write a profile that gets replies, send better first messages, plan easy first dates and ask what someone is looking for.',
  path: '/guides',
})

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: `${brand.name} dating guides`,
  url: `${SITE_URL}/guides`,
  hasPart: GUIDES.map((g) => ({ '@type': 'Article', headline: g.title, url: `${SITE_URL}/guides/${g.slug}` })),
}

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14 pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <header className="max-w-2xl">
        <p className="text-link text-xs font-black tracking-[0.2em] uppercase">Guides</p>
        <h1 className="font-display mt-3 text-5xl leading-[1.02] font-semibold sm:text-6xl">
          Better dates start before the date.
        </h1>
        <p className="text-muted-foreground mt-5 text-lg">
          Short, practical advice on profiles, first messages and first dates. No games, no tricks, just what helps two
          people figure out if they’re on the same page.
        </p>
      </header>

      <ul className="mt-12 grid gap-4 sm:grid-cols-2">
        {GUIDES.map((guide) => (
          <li key={guide.slug}>
            <GuideCard guide={guide} minutes={readingMinutes(guide)} />
          </li>
        ))}
      </ul>

      <DatingLinks className="mt-16" />

      <section className="bg-ink-950 text-ink-50 relative mt-16 overflow-hidden rounded-[2rem] px-6 py-12 text-center sm:px-12">
        <div
          aria-hidden
          className="bg-brand-600/30 absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full blur-3xl"
        />
        <h2 className="font-display relative text-4xl leading-[1.05] font-semibold sm:text-5xl">
          Skip the guessing entirely.
        </h2>
        <p className="text-ink-300 relative mx-auto mt-4 max-w-md">
          On {brand.name}, everyone says what they’re looking for up front, and {brand.signatureFeature} shows how well
          you line up before you match.
        </p>
        <Button asChild size="lg" className="relative mt-7">
          <Link href="/signup">
            Join free <ArrowRight />
          </Link>
        </Button>
      </section>
    </div>
  )
}
