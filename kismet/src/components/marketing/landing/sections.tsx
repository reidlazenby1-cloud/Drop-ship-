import Link from 'next/link'
import { ArrowRight, Check, ChevronDown, Crown, Gem } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VennIcon } from '@/components/brand/venn-icon'
import { SamePageDemo } from '@/components/marketing/landing/same-page-demo'
import { SectionHeading } from '@/components/marketing/section-heading'
import { actionsCopy, brand } from '@/config/brand'
import { FAQ } from '@/config/faq'
import { formatMoney, type Plan, type Tier } from '@/config/plans'
import { getPlans } from '@/lib/server/billing'
import { cn } from '@/lib/utils'

const MARQUEE = [
  '💞 Looking for my person',
  'You both want kids',
  '🌹 Serious, but no rush',
  'Neither of you smokes',
  '🎶 Both into live music',
  '🥂 Fun first, open to more',
  'You answered the same prompt',
  '☕ Both coffee people',
]

/** Rose ticker between the hero and the rest of the page: the kind of thing Same Page tells you. Decorative. */
export function Marquee() {
  return (
    <div aria-hidden className="bg-brand-600 overflow-hidden border-y border-black/10 py-3.5 text-white">
      <div className="animate-marquee flex w-max gap-8 whitespace-nowrap">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex gap-8">
            {[...MARQUEE, ...MARQUEE].map((item, i) => (
              <span key={`${copy}-${i}`} className="font-display flex items-center gap-8 text-2xl font-medium">
                {item}
                <VennIcon className="size-5 opacity-70" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const WEIGHTS = [
  [
    40,
    'What you’re looking for',
    'Long-term, short-term or figuring it out. The closer your answers, the higher the score.',
  ],
  [25, 'Lifestyle', 'Kids count most, then drinking and smoking.'],
  [25, 'Shared interests', 'A couple of real overlaps beat a long list of loose ones.'],
  [10, 'Prompts', 'Answering the same prompts, and using the same words.'],
] as const

/** The signature feature: what goes into the score, and a live demo with the same math as the app. */
export function SamePageSection() {
  return (
    <section id="same-page" aria-labelledby="same-page-title" className="bg-muted/40 scroll-mt-20 border-y">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:py-32 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-16">
        <div className="min-w-0 lg:sticky lg:top-28">
          <p className="text-link text-xs font-extrabold tracking-[0.18em] uppercase">Signature feature</p>
          <h2
            id="same-page-title"
            className="font-display mt-4 text-[clamp(3.25rem,10vw,4.75rem)] leading-[0.95] font-semibold tracking-[-0.035em]"
          >
            Same <span className="text-brand-700 dark:text-brand-400">Page</span>
          </h2>
          <p className="text-muted-foreground mt-5 text-lg leading-relaxed">
            You find out about chemistry on the date. Whether you want the same things shouldn&apos;t be a mystery.{' '}
            {brand.signatureFeature} compares what matters most, turns it into a score from 0 to 100 and shows its work.
          </p>
          <dl className="mt-9 grid gap-5">
            {WEIGHTS.map(([weight, title, body]) => (
              <div key={title} className="grid grid-cols-[4.25rem_1fr] gap-x-4">
                <dt className="contents">
                  <span className="font-display text-[1.75rem] leading-none font-semibold tabular-nums">{weight}%</span>
                  <span className="self-center font-extrabold">{title}</span>
                </dt>
                <dd className="text-muted-foreground col-start-2 mt-1">{body}</dd>
                <span aria-hidden className="bg-border col-start-2 mt-3 block h-1 overflow-hidden rounded-full">
                  <span className="bg-primary block h-full rounded-full" style={{ width: `${weight * 2.5}%` }} />
                </span>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground mt-9 text-sm leading-relaxed">
            Skipped a question? It counts as neutral, never against you. And every answer is on the profile, so nothing
            hides behind the number.
          </p>
        </div>
        <SamePageDemo />
      </div>
    </section>
  )
}

/** Free, Plus and Select, priced from Stripe (cached), so the page never shows a stale price. */
export async function Pricing() {
  const { plans } = await getPlans()
  const fromPrice = (tier: Tier) =>
    plans
      .filter((p) => p.tier === tier)
      .reduce<Plan | undefined>((best, p) => (!best || p.perMonthCents < best.perMonthCents ? p : best), undefined)
  const monthlyOf = (tier: Tier) =>
    plans.find((p) => p.tier === tier && p.interval === 'month' && p.intervalCount === 1)
  const free = [
    `Full ${brand.signatureFeature} scores and reasons`,
    '3 hand-picked matches every day',
    'Free likes every day, and a star every week',
    'Likes with a comment on any photo or prompt',
    'Unlimited messages and Verified badge',
    'Every safety tool. Safety is never a paid feature',
  ]
  const plus = [
    'See everyone who likes you',
    'Unlimited likes',
    '6 daily picks and 5 stars a week',
    'A boost every month',
    'Rewind your last swipe',
    'Dealbreaker filters: kids, drinking, smoking, minimum match',
  ]
  const select = ['Your likes are seen first', '10 daily picks', '10 stars a week', 'A boost every week']
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 sm:py-32"
    >
      <SectionHeading
        id="pricing-title"
        eyebrow="Pricing"
        title="Free to date. More when you want it."
        intro="Everything you need to meet someone is free. Upgrade when you want to skip ahead."
      />
      <div className="mt-14 grid gap-4 lg:grid-cols-3">
        <div className="bg-card flex flex-col rounded-[2rem] border p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h3 className="text-2xl font-extrabold">{brand.name}</h3>
          <p className="mt-2">
            <span className="font-display text-5xl font-semibold">$0</span>
            <span className="text-muted-foreground ml-2 font-semibold">forever</span>
          </p>
          <p className="text-muted-foreground mt-1 text-sm">No card needed.</p>
          <PerkList items={free} />
          <Button asChild size="lg" variant="outline" className="mt-8">
            <Link href="/signup">Join free</Link>
          </Button>
        </div>
        <TierCard
          tier="plus"
          name={brand.premiumName}
          from={fromPrice('plus')}
          monthly={monthlyOf('plus')}
          lead="Everything in free, plus:"
          items={plus}
        />
        <TierCard
          tier="select"
          name={brand.selectName}
          from={fromPrice('select')}
          monthly={monthlyOf('select')}
          lead="Everything in Plus, and:"
          items={select}
        />
      </div>
      <p className="text-muted-foreground mt-6 text-center text-sm">
        Need one more chance this week? Stars and boosts are also sold in small packs, no membership needed.
      </p>
    </section>
  )
}

function TierCard({
  tier,
  name,
  from,
  monthly,
  lead,
  items,
}: {
  tier: Tier
  name: string
  from: Plan | undefined
  monthly: Plan | undefined
  lead: string
  items: string[]
}) {
  const gold = tier === 'select'
  const Icon = gold ? Gem : Crown
  return (
    <div
      className={cn(
        'dark grain bg-ink-950 text-ink-50 relative flex flex-col overflow-hidden rounded-[2rem] border p-6 shadow-[var(--shadow-card)] sm:p-8',
        gold ? 'border-gold/30' : 'border-white/10',
      )}
    >
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -top-24 -right-24 size-72 rounded-full blur-3xl',
          gold ? 'bg-gold/20' : 'bg-brand-600/30',
        )}
      />
      <h3 className="relative flex items-center gap-2 text-2xl font-extrabold">
        <Icon aria-hidden className={cn('size-6', gold ? 'text-gold' : 'text-brand-400')} /> {name}
      </h3>
      {from ? (
        <p className="relative mt-2">
          <span className="text-ink-300 mr-2 font-semibold">from</span>
          <span className="font-display text-5xl font-semibold">{formatMoney(from.perMonthCents, from.currency)}</span>
          <span className="text-ink-300 ml-1 font-semibold">/month</span>
        </p>
      ) : null}
      {from && monthly && from.key !== monthly.key ? (
        <p className="text-ink-300 relative mt-1 text-sm">
          Billed {formatMoney(from.amountCents, from.currency)} per{' '}
          {from.interval === 'year' ? 'year' : `${from.intervalCount} months`}, or{' '}
          {formatMoney(monthly.amountCents, monthly.currency)} month to month. Cancel anytime.
        </p>
      ) : (
        <p className="text-ink-300 relative mt-1 text-sm">Cancel anytime.</p>
      )}
      <p className="text-ink-200 relative mt-6 text-sm font-bold">{lead}</p>
      <PerkList items={items} className="relative" iconClassName={gold ? 'text-gold' : undefined} />
      <Button asChild size="lg" className={cn('relative mt-8', gold && 'bg-gold text-ink-950 hover:bg-gold/90')}>
        <Link href="/signup">Start free, upgrade anytime</Link>
      </Button>
    </div>
  )
}

function PerkList({
  items,
  className,
  iconClassName,
}: {
  items: string[]
  className?: string
  iconClassName?: string
}) {
  return (
    <ul className={cn('mt-6 grid flex-1 content-start gap-3', className)}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Check className={cn('text-link mt-0.5 size-5 shrink-0', iconClassName)} strokeWidth={2.6} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  )
}

/** Native details/summary: accessible, works without JavaScript. */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-24 sm:py-32 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <SectionHeading
          id="faq-title"
          eyebrow="FAQ"
          title="Questions, answered."
          intro={
            <>
              Anything else? Write to{' '}
              <a href={`mailto:${brand.supportEmail}`} className="text-link font-semibold underline underline-offset-4">
                {brand.supportEmail}
              </a>
              .
            </>
          }
          className="lg:sticky lg:top-28 lg:self-start"
        />
        <div className="grid content-start gap-3">
          {FAQ.map((item) => (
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
      </div>
    </section>
  )
}

export function FinalCta({
  title = (
    <>
      Your person is probably <span className="text-brand-400">already looking.</span>
    </>
  ),
  body = `Say what you want, see who wants the same, and skip the guessing. When it clicks: ${actionsCopy.match.title}`,
}: {
  title?: React.ReactNode
  body?: string
}) {
  return (
    <section className="px-5 pb-24 sm:pb-32">
      <div className="dark grain bg-ink-950 text-ink-50 relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] px-6 py-16 text-center sm:px-12 sm:py-24">
        <div
          aria-hidden
          className="bg-brand-600/30 pointer-events-none absolute -bottom-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full blur-3xl"
        />
        <div className="relative">
          <VennIcon className="fill-brand-400 text-brand-400 mx-auto size-10" />
          <h2 className="font-display mx-auto mt-6 max-w-3xl text-[clamp(2.6rem,7vw,4.5rem)] leading-[1.0] font-semibold tracking-[-0.03em] text-balance">
            {title}
          </h2>
          <p className="text-ink-300 mx-auto mt-5 max-w-md text-lg">{body}</p>
          <Button asChild size="xl" className="mt-9">
            <Link href="/signup">
              Join free <ArrowRight />
            </Link>
          </Button>
          <p className="text-ink-400 mt-4 text-sm">Free to join · 18+ · {brand.name} never sells your data</p>
        </div>
      </div>
    </section>
  )
}
