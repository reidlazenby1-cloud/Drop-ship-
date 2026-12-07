import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Globe2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RadiusMap } from '@/components/marketing/dating/radius-map'
import { Breadcrumbs } from '@/components/marketing/dating/sections'
import { launchStatus } from '@/components/marketing/dating/metro-page'
import { FinalCta } from '@/components/marketing/landing/sections'
import { SectionHeading } from '@/components/marketing/section-heading'
import { brand } from '@/config/brand'
import { DEFAULT_DISTANCE_MI, INTENTS, METROS, roughly } from '@/config/dating'
import { breadcrumbLd, jsonLdGraph, jsonLdScript, organizationLd, pageMetadata, webPageLd, websiteLd } from '@/lib/seo'

const TITLE = 'Dating by city'
const DESCRIPTION = `How ${brand.name} works in ${METROS.map((m) => m.name)
  .join(', ')
  .replace(
    /, ([^,]*)$/,
    ' and $1',
  )}, where we stand in each city, and guides for long-term relationships and dating over 30.`

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: '/dating' })

const jsonLd = jsonLdGraph(
  organizationLd(),
  websiteLd(),
  webPageLd({ path: '/dating', name: `${TITLE} · ${brand.name}`, description: DESCRIPTION, type: 'CollectionPage' }),
  breadcrumbLd([{ name: 'Dating', path: '/dating' }]),
)

export default function DatingIndexPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <section className="dark grain bg-ink-950 text-ink-50 relative overflow-hidden">
        <div
          aria-hidden
          className="bg-brand-600/25 pointer-events-none absolute -top-56 right-[-12rem] size-[40rem] rounded-full blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-5 pt-8 pb-20 sm:pt-10 lg:pb-24">
          <Breadcrumbs
            items={[
              { name: 'Home', href: '/' },
              { name: 'Dating', href: '/dating' },
            ]}
          />
          <div className="mt-10 max-w-3xl">
            <p className="text-brand-300 text-xs font-extrabold tracking-[0.18em] uppercase">{brand.name} by city</p>
            <h1 className="font-display mt-4 text-[clamp(3rem,9vw,5.25rem)] leading-[0.96] font-semibold tracking-[-0.035em] text-balance">
              Dating, one city <span className="text-brand-400">at a time.</span>
            </h1>
            <p className="text-ink-300 mt-6 max-w-2xl text-lg leading-relaxed sm:text-xl">
              Anyone 18 or older can join {brand.name}. We’re starting with a few cities so the people you see are close
              enough to meet. Here’s where we are, honestly, and how it works in each.
            </p>
          </div>

          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {METROS.map((metro) => {
              const status = launchStatus(metro)
              return (
                <li key={metro.slug}>
                  <Link
                    href={`/dating/${metro.slug}`}
                    className="group glass flex h-full flex-col rounded-[2rem] p-5 transition hover:bg-white/[0.08]"
                  >
                    <RadiusMap metro={metro} framed={false} />
                    <span className="mt-4 flex items-center justify-between gap-3">
                      <span className="font-display text-3xl font-semibold">{metro.name}</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-extrabold tracking-wider uppercase">
                        {metro.status === 'early' ? 'New' : 'Open'}
                      </span>
                    </span>
                    <span className="text-ink-300 mt-1 text-sm">
                      {metro.label} and about {roughly(metro.placesInRange)} places within {DEFAULT_DISTANCE_MI} miles
                    </span>
                    <span className="text-brand-300 mt-4 flex items-center gap-1.5 text-sm font-extrabold">
                      Dating in {metro.name}
                      <ArrowRight aria-hidden className="size-4 transition group-hover:translate-x-0.5" />
                    </span>
                    <span className="sr-only">{status.headline}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="intents" className="mx-auto max-w-6xl px-5 py-24 sm:py-28">
        <SectionHeading
          id="intents"
          eyebrow="Dating with intent"
          title="Whatever you’re looking for, say it first."
          intro={`${brand.name} puts what you want on your profile and weighs it most in every ${brand.signatureFeature} score.`}
        />
        <ul className="mt-12 grid gap-4 md:grid-cols-2">
          {INTENTS.map((intent) => (
            <li key={intent.slug}>
              <Link
                href={`/dating/${intent.slug}`}
                className="group bg-card hover:border-foreground/25 flex h-full flex-col rounded-[2rem] border p-6 shadow-[var(--shadow-card)] transition sm:p-8"
              >
                <span className="text-link text-xs font-extrabold tracking-[0.18em] uppercase">{intent.eyebrow}</span>
                <span className="font-display mt-3 text-3xl leading-[1.08] font-semibold text-balance">
                  {intent.title}
                </span>
                <span className="text-muted-foreground mt-3 flex-1 leading-relaxed">{intent.description}</span>
                <span className="text-link mt-6 flex items-center gap-1.5 text-sm font-extrabold">
                  Read more <ArrowRight aria-hidden className="size-4 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="elsewhere" className="bg-muted/40 border-y">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-20 md:grid-cols-[auto_1fr_auto] md:items-center">
          <span className="bg-card flex size-14 items-center justify-center rounded-2xl border">
            <Globe2 aria-hidden className="text-link size-7" />
          </span>
          <div>
            <h2 id="elsewhere" className="font-display text-3xl font-semibold tracking-[-0.02em]">
              Not near one of these?
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl leading-relaxed">
              Join anyway: pick your town from more than 28,000 places in {brand.name}’s city list. Early on there may
              be few people near you. Daily picks only include people within your distance, so widen it or check back as
              people join.
            </p>
          </div>
          <Button asChild size="lg" className="self-start md:self-auto">
            <Link href="/signup">Join free</Link>
          </Button>
        </div>
      </section>

      <div className="pt-24 sm:pt-28">
        <FinalCta />
      </div>
    </>
  )
}
