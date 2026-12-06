import Link from 'next/link'
import {
  ArrowRight,
  Ban,
  BadgeCheck,
  Check,
  ChevronDown,
  Crown,
  Eye,
  Gem,
  HeartHandshake,
  MapPin,
  MessageSquareLock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VennIcon } from '@/components/brand/venn-icon'
import { SamePageDemo } from '@/components/marketing/landing/same-page-demo'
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
    <div aria-hidden className="bg-brand-600 overflow-hidden border-y border-black/10 py-3 text-white">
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

function SectionHeading({ eyebrow, title, intro }: { eyebrow: string; title: React.ReactNode; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-link text-xs font-extrabold tracking-[0.16em] uppercase">{eyebrow}</p>
      <h2 className="font-display mt-3 text-[2.6rem] leading-[1.04] font-semibold text-balance sm:text-[3.5rem]">
        {title}
      </h2>
      {intro ? <p className="text-muted-foreground mt-4 text-lg">{intro}</p> : null}
    </div>
  )
}

export function HowItWorks() {
  const steps = [
    {
      n: '1',
      title: 'Say what you want',
      body: 'Long-term, short-term or still figuring it out. Kids, drinking, smoking. It takes ten seconds, and everyone sees everyone’s answer.',
      visual: (
        <div className="flex flex-wrap gap-2">
          {['💞 Long-term', '👶 Wants kids', '🍷 Drinks socially', '🚭 Doesn’t smoke'].map((chip) => (
            <span key={chip} className="bg-muted rounded-full px-3 py-1.5 text-sm font-bold">
              {chip}
            </span>
          ))}
        </div>
      ),
    },
    {
      n: '2',
      title: 'See where you overlap',
      body: `Every profile shows a ${brand.signatureFeature} score out of 100 and the reasons behind it. You know why before you swipe.`,
      visual: (
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-primary text-primary-foreground font-display rounded-full px-3 py-1 text-lg font-semibold">
            92 · Rare match
          </span>
          <span className="bg-muted rounded-full px-3 py-1.5 text-sm font-bold">You both want kids</span>
          <span className="bg-muted rounded-full px-3 py-1.5 text-sm font-bold">Both into hiking</span>
        </div>
      ),
    },
    {
      n: '3',
      title: 'Like something specific',
      body: 'Like a photo or a prompt and add a comment. If they like you back, your comment starts the conversation.',
      visual: (
        <div className="grid w-full gap-2">
          <div className="bg-muted rounded-2xl p-3">
            <p className="text-muted-foreground text-[11px] font-extrabold tracking-wider uppercase">
              My ideal first date
            </p>
            <p className="font-display mt-1 text-lg leading-snug font-medium">Tacos, then a long walk…</p>
          </div>
          <span className="bg-primary text-primary-foreground justify-self-end rounded-2xl rounded-br-md px-3 py-2 text-sm font-bold">
            Okay, but which taco place?
          </span>
        </div>
      ),
    },
  ]
  return (
    <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
      <SectionHeading eyebrow="How it works" title="Less swiping in the dark." />
      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {steps.map((step) => (
          <li key={step.n} className="bg-card flex flex-col rounded-3xl border p-6">
            <span className="bg-primary/10 text-link font-display flex size-10 items-center justify-center rounded-full text-xl font-semibold">
              {step.n}
            </span>
            <h3 className="mt-4 text-2xl font-extrabold">{step.title}</h3>
            <p className="text-muted-foreground mt-2">{step.body}</p>
            <div className="mt-6 flex flex-1 items-end">{step.visual}</div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function SamePageSection() {
  const weights = [
    [
      '40%',
      'What you’re looking for',
      'Long-term, short-term or figuring it out. The closer your answers, the higher the score.',
    ],
    ['25%', 'Lifestyle', 'Kids count most, then drinking and smoking.'],
    ['25%', 'Shared interests', 'A couple of real overlaps beat a long list of loose ones.'],
    ['10%', 'Prompts', 'Answering the same prompts, and using the same words.'],
  ] as const
  return (
    <section id="same-page" className="scroll-mt-20 border-t">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_1.05fr] lg:items-start">
        <div className="min-w-0 lg:sticky lg:top-28">
          <p className="text-link text-xs font-extrabold tracking-[0.16em] uppercase">Signature feature</p>
          <h2 className="font-display mt-3 text-[3.25rem] leading-none font-semibold sm:text-[4.25rem]">
            Same <span className="text-brand-700 dark:text-brand-400">Page</span>
          </h2>
          <p className="text-muted-foreground mt-5 text-lg">
            You find out about chemistry on the date. Whether you want the same things shouldn&apos;t be a mystery.{' '}
            {brand.signatureFeature} compares what matters most, turns it into a score from 0 to 100 and shows its work.
          </p>
          <dl className="mt-8 grid gap-4">
            {weights.map(([weight, title, body]) => (
              <div key={title} className="grid grid-cols-[3.75rem_1fr] items-baseline gap-x-3">
                <dt className="contents">
                  <span className="font-display text-2xl font-semibold tabular-nums">{weight}</span>
                  <span className="font-extrabold">{title}</span>
                </dt>
                <dd className="text-muted-foreground col-start-2">{body}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground mt-8 text-sm">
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
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
      <SectionHeading
        eyebrow="Pricing"
        title="Free to date. More when you want it."
        intro="Everything you need to meet someone is free. Upgrade when you want to skip ahead."
      />
      <div className="mt-12 grid gap-4 lg:grid-cols-3">
        <div className="bg-card flex flex-col rounded-[2rem] border p-6 sm:p-8">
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
        'dark bg-ink-950 text-ink-50 relative flex flex-col overflow-hidden rounded-[2rem] border p-6 sm:p-8',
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
        <Icon className={cn('size-6', gold ? 'text-gold' : 'text-brand-400')} /> {name}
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
    <ul className={`mt-6 grid flex-1 content-start gap-3 ${className ?? ''}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Check className={cn('text-link mt-0.5 size-5 shrink-0', iconClassName)} strokeWidth={2.6} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  )
}

export function SafetySection() {
  const items = [
    {
      icon: BadgeCheck,
      title: '18+ only',
      body: 'Everyone confirms their birthday at signup. Under 18 is a hard no, checked again on our side.',
    },
    {
      icon: Eye,
      title: 'Every photo reviewed',
      body: 'New photos are checked before anyone sees them, and our team acts on reports fast. The people you see are real.',
    },
    {
      icon: MessageSquareLock,
      title: 'Filtered openers',
      body: 'Until you reply, first messages can’t carry links, contact details or photos. Scammers hate it.',
    },
    {
      icon: Ban,
      title: 'Block means gone',
      body: 'Report or block from any profile or chat. Blocked people can’t see you, find you or message you. Ever.',
    },
    {
      icon: MapPin,
      title: 'Location stays vague',
      body: 'We match on your city and round every distance. Your exact location never leaves your phone.',
    },
    {
      icon: HeartHandshake,
      title: 'First-date checklist',
      body: 'Your first match comes with a quick safety card: meet in public, tell a friend, get yourself home.',
    },
  ]
  return (
    <section id="safety" className="bg-muted/60 scroll-mt-20 border-y">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Safety" title="Built in, not bolted on." />
          <Button asChild variant="outline" className="self-start md:self-auto">
            <Link href="/safety">
              Safety center <ArrowRight />
            </Link>
          </Button>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: Icon, title, body }) => (
            <li key={title} className="bg-card rounded-3xl border p-6">
              <span className="bg-primary/10 text-link flex size-11 items-center justify-center rounded-2xl">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
              <p className="text-muted-foreground mt-1.5">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Native details/summary: accessible, works without JavaScript. */
export function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-24">
      <SectionHeading eyebrow="FAQ" title="Questions, answered" />
      <div className="mt-10 grid gap-3">
        {FAQ.map((item) => (
          <details key={item.q} className="group bg-card rounded-3xl border open:shadow-[var(--shadow-card)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-lg font-extrabold [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown className="text-muted-foreground size-5 shrink-0 transition group-open:rotate-180" />
            </summary>
            <p className="text-muted-foreground -mt-1 px-5 pb-5">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function FinalCta() {
  return (
    <section className="px-5 pb-24">
      <div className="dark grain bg-ink-950 text-ink-50 relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] px-6 py-16 text-center sm:px-12 sm:py-20">
        <div
          aria-hidden
          className="bg-brand-600/30 pointer-events-none absolute -bottom-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full blur-3xl"
        />
        <div className="relative">
          <VennIcon className="text-brand-400 mx-auto size-9" />
          <h2 className="font-display mx-auto mt-5 max-w-3xl text-[2.75rem] leading-[1.02] font-semibold text-balance sm:text-[4.25rem]">
            Your person is probably <span className="text-brand-400">already looking.</span>
          </h2>
          <p className="text-ink-300 mx-auto mt-5 max-w-md text-lg">
            Say what you want, see who wants the same, and skip the guessing. When it clicks: {actionsCopy.match.title}
          </p>
          <Button asChild size="xl" className="mt-8">
            <Link href="/signup">Join free</Link>
          </Button>
          <p className="text-ink-400 mt-4 text-sm">Free to join · 18+ · {brand.name} never sells your data</p>
        </div>
      </div>
    </section>
  )
}
