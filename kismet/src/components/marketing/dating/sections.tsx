import Link from 'next/link'
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  MessageSquareLock,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScoreBuild } from '@/components/marketing/landing/score-build'
import { GuideCard } from '@/components/marketing/guides/guide-body'
import { SectionHeading } from '@/components/marketing/section-heading'
import { brand } from '@/config/brand'
import { INTENTS, METROS, roughly, type DatingPage } from '@/config/dating'
import { getGuide, readingMinutes } from '@/config/guides'
import { cn } from '@/lib/utils'

/** Visible breadcrumbs that mirror the BreadcrumbList structured data. */
export function Breadcrumbs({ items, className }: { items: { name: string; href: string }[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="text-ink-300 flex flex-wrap items-center gap-1 text-sm font-semibold">
        {items.map((item, i) => {
          const last = i === items.length - 1
          return (
            <li key={item.href} className="flex items-center gap-1">
              {last ? (
                <span aria-current="page" className="text-ink-100">
                  {item.name}
                </span>
              ) : (
                <>
                  <Link href={item.href} className="hover:text-ink-50 underline-offset-4 hover:underline">
                    {item.name}
                  </Link>
                  <ChevronRight aria-hidden className="size-3.5 opacity-60" />
                </>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** The dark opening band every /dating page shares: copy on the left, a page-specific visual on the right. */
export function DatingHero({
  breadcrumbs,
  pill,
  title,
  intro,
  primary,
  secondary,
  children,
}: {
  breadcrumbs: { name: string; href: string }[]
  pill: React.ReactNode
  title: React.ReactNode
  intro: string
  primary: { href: string; label: string }
  secondary?: { href: string; label: string }
  children: React.ReactNode
}) {
  return (
    <section className="dark grain bg-ink-950 text-ink-50 relative overflow-hidden">
      <div
        aria-hidden
        className="bg-brand-600/25 pointer-events-none absolute -top-56 right-[-12rem] size-[40rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden
        className="bg-iris/15 pointer-events-none absolute bottom-[-18rem] left-[-12rem] size-[34rem] rounded-full blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-5 pt-8 pb-20 sm:pt-10 lg:pb-24">
        <Breadcrumbs items={breadcrumbs} />
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase">
              {pill}
            </p>
            <h1 className="font-display mt-6 text-[clamp(3rem,9vw,5.25rem)] leading-[0.96] font-semibold tracking-[-0.035em] text-balance">
              {title}
            </h1>
            <p className="text-ink-300 mt-6 max-w-xl text-lg leading-relaxed sm:text-xl">{intro}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl">
                <Link href={primary.href}>{primary.label}</Link>
              </Button>
              {secondary ? (
                <Button
                  asChild
                  size="xl"
                  variant="ghost"
                  className="text-ink-50 border border-white/15 hover:bg-white/10"
                >
                  <Link href={secondary.href}>
                    {secondary.label} <ArrowDown />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
          <div className="mx-auto w-full max-w-md lg:max-w-none">{children}</div>
        </div>
      </div>
    </section>
  )
}

const WEIGHTS = [
  [40, 'What you’re looking for'],
  [25, 'Lifestyle: kids, drinking, smoking'],
  [25, 'Shared interests'],
  [10, 'Prompts'],
] as const

/** Same Page in one band: the four weights and the score building itself, the same visual as the home page. */
export function SamePagePanel({ intro }: { intro: string }) {
  return (
    <section aria-labelledby="same-page-panel" className="dark grain bg-ink-950 text-ink-50 relative overflow-hidden">
      <div
        aria-hidden
        className="bg-brand-600/20 pointer-events-none absolute top-1/2 -right-40 size-[34rem] -translate-y-1/2 rounded-full blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:py-28 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
        <div>
          <SectionHeading
            id="same-page-panel"
            tone="inverse"
            eyebrow={`What ${brand.signatureFeature} tells you`}
            title="Know where you stand before you match."
            intro={intro}
          />
          <dl className="mt-9 grid gap-4">
            {WEIGHTS.map(([weight, label]) => (
              <div key={label} className="grid grid-cols-[4.25rem_1fr] items-center gap-x-4">
                <dt className="font-display text-[1.75rem] leading-none font-semibold tabular-nums">{weight}%</dt>
                <dd className="text-ink-100 font-bold">
                  {label}
                  <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-white/10">
                    <span className="bg-brand-400 block h-full rounded-full" style={{ width: `${weight * 2.5}%` }} />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <Link
            href="/#same-page"
            className="text-brand-300 mt-8 inline-flex items-center gap-1.5 font-extrabold hover:underline"
          >
            Try it with your own answers <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ScoreBuild />
      </div>
    </section>
  )
}

const TRUST = [
  {
    icon: BadgeCheck,
    iconClass: 'fill-azure stroke-white',
    title: 'Selfie verification',
    body: 'A selfie with a random pose, checked by a person against your photos. Pass and you get the Verified badge; the selfie is deleted after review. Filtering to Verified people is free.',
  },
  {
    icon: MessageSquareLock,
    iconClass: 'text-link',
    title: 'First-message filters',
    body: 'Until someone replies, openers can’t include links, phone numbers, email addresses, profanity or photos.',
  },
  {
    icon: ShieldCheck,
    iconClass: 'text-link',
    title: 'Safety tools, free for everyone',
    body: 'Report or block from any profile or chat, every photo reviewed before it’s visible, city-level location only, and a first-date checklist with your first match.',
  },
]

export function TrustGrid({ place }: { place?: string }) {
  return (
    <section aria-labelledby="trust-grid" className="mx-auto max-w-6xl px-5 py-24 sm:py-28">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          id="trust-grid"
          eyebrow="Verification and safety"
          title={place ? `Real people in ${place}, safe by default.` : 'Real people, safe by default.'}
          intro={`Safety is never a paid feature on ${brand.name}.`}
        />
        <Button asChild variant="outline" className="self-start md:self-auto">
          <Link href="/safety">
            Safety center <ArrowRight />
          </Link>
        </Button>
      </div>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {TRUST.map(({ icon: Icon, iconClass, title, body }) => (
          <li key={title} className="bg-card rounded-[1.75rem] border p-6 shadow-[var(--shadow-card)] sm:p-7">
            <span className="bg-muted flex size-12 items-center justify-center rounded-2xl">
              <Icon aria-hidden strokeWidth={2.25} className={cn('size-6', iconClass)} />
            </span>
            <h3 className="mt-5 text-xl font-extrabold">{title}</h3>
            <p className="text-muted-foreground mt-2 leading-relaxed">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function GuidesGrid({ slugs, title }: { slugs: string[]; title: string }) {
  const guides = slugs.map((slug) => getGuide(slug)).filter((g) => g !== null)
  return (
    <section aria-labelledby="guides-grid" className="bg-muted/40 border-y">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:py-28">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading id="guides-grid" eyebrow="Dating guides" title={title} />
          <Link href="/guides" className="text-link inline-flex items-center gap-1.5 font-extrabold hover:underline">
            All guides <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2">
          {guides.map((guide) => (
            <li key={guide.slug}>
              <GuideCard guide={guide} minutes={readingMinutes(guide)} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Questions and answers in native details elements. The same items feed the page's FAQPage data. */
export function FaqList({ items, title }: { items: { q: string; a: string }[]; title: string }) {
  return (
    <section
      aria-labelledby="dating-faq"
      className="mx-auto grid max-w-6xl gap-10 px-5 py-24 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16"
    >
      <SectionHeading id="dating-faq" eyebrow="FAQ" title={title} className="lg:sticky lg:top-28 lg:self-start" />
      <div className="grid content-start gap-3">
        {items.map((item) => (
          <details key={item.q} className="group bg-card rounded-3xl border open:shadow-[var(--shadow-card)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-lg font-extrabold [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                aria-hidden
                className="text-muted-foreground size-5 shrink-0 transition group-open:rotate-180"
              />
            </summary>
            <p className="text-muted-foreground -mt-1 px-5 pb-5 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/** Every other /dating page, so each one links to the rest. */
export function ExploreDating({ current }: { current?: DatingPage }) {
  const metros = METROS.filter((m) => m.slug !== current?.slug)
  const intents = INTENTS.filter((i) => i.slug !== current?.slug)
  return (
    <section aria-labelledby="explore-dating" className="border-t">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <h2 id="explore-dating" className="font-display text-3xl font-semibold tracking-[-0.02em]">
          More on {brand.name}
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <p className="text-muted-foreground text-xs font-extrabold tracking-[0.18em] uppercase">Cities</p>
            <ul className="mt-4 grid gap-2">
              {metros.map((m) => (
                <li key={m.slug}>
                  <ExploreLink href={`/dating/${m.slug}`} title={`Dating in ${m.label}`}>
                    {m.name} and about {roughly(m.placesInRange)} nearby places
                  </ExploreLink>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-extrabold tracking-[0.18em] uppercase">
              Dating with intent
            </p>
            <ul className="mt-4 grid gap-2">
              {intents.map((i) => (
                <li key={i.slug}>
                  <ExploreLink href={`/dating/${i.slug}`} title={i.name}>
                    {i.title}
                  </ExploreLink>
                </li>
              ))}
              {current ? (
                <li>
                  <ExploreLink href="/dating" title="Everywhere Kismet is open">
                    Cities, launch status and how Kismet works locally
                  </ExploreLink>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Compact links to the city and intent pages, for guides and other pages outside /dating. */
export function DatingLinks({ title = `${brand.name} by city`, className }: { title?: string; className?: string }) {
  return (
    <nav aria-labelledby="dating-links" className={className}>
      <h2 id="dating-links" className="font-display text-2xl font-semibold tracking-[-0.02em]">
        {title}
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
        {[
          ...METROS.map((m) => ({ href: `/dating/${m.slug}`, label: `Dating in ${m.name}` })),
          ...INTENTS.map((i) => ({ href: `/dating/${i.slug}`, label: i.name })),
          { href: '/dating', label: 'All cities' },
        ].map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="bg-card hover:border-foreground/25 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 transition"
            >
              {l.label}
              <ArrowRight aria-hidden className="text-link size-3.5" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function ExploreLink({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group bg-card hover:border-foreground/25 flex items-center justify-between gap-4 rounded-2xl border p-4 transition"
    >
      <span className="min-w-0">
        <span className="block font-extrabold">{title}</span>
        <span className="text-muted-foreground mt-0.5 block text-sm leading-snug">{children}</span>
      </span>
      <ArrowRight aria-hidden className="text-link size-5 shrink-0 transition group-hover:translate-x-0.5" />
    </Link>
  )
}
