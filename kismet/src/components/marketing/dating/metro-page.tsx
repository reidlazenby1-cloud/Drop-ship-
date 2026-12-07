import Link from 'next/link'
import { BadgeCheck, CalendarHeart, MapPin, MoonStar } from 'lucide-react'
import { VennIcon } from '@/components/brand/venn-icon'
import { RadiusMap } from '@/components/marketing/dating/radius-map'
import {
  DatingHero,
  ExploreDating,
  FaqList,
  GuidesGrid,
  SamePagePanel,
  TrustGrid,
} from '@/components/marketing/dating/sections'
import { FinalCta } from '@/components/marketing/landing/sections'
import { SectionHeading } from '@/components/marketing/section-heading'
import { brand } from '@/config/brand'
import {
  DEFAULT_DISTANCE_KM,
  DEFAULT_DISTANCE_MI,
  distanceKm,
  MAX_DISTANCE_MI,
  MIN_DISTANCE_MI,
  otherMetros,
  roughly,
  toMiles,
  type Metro,
} from '@/config/dating'

export const METRO_GUIDES = [
  'first-date-ideas',
  'first-message-ideas',
  'dating-profile-tips',
  'what-are-you-looking-for',
]

/** Launch status in plain words. Never a member count: just what's true about the city today. */
export function launchStatus(metro: Metro) {
  return metro.status === 'early'
    ? {
        pill: `New in ${metro.name} · Free to join`,
        headline: `${brand.name} is new in ${metro.name}.`,
        body: `Anyone 18 or older can join today. We’re growing one city at a time, so in these early days you’ll see fewer people than on apps that have been around for years. Every profile you do see shows what they’re looking for and how well you fit, and Today’s Kismet only ever picks from people within your distance.`,
      }
    : {
        pill: `Open in ${metro.name} · Free to join`,
        headline: `${brand.name} is open in ${metro.name}.`,
        body: `Anyone 18 or older can join. Every profile shows what they’re looking for and how well you fit, and Today’s Kismet picks from people within your distance.`,
      }
}

/** Real questions people ask about a city, answered from the city's own data. */
export function metroFaq(metro: Metro) {
  const status = launchStatus(metro)
  const neighbor = metro.nearby[0]!
  const neighborMiles = toMiles(distanceKm(metro, neighbor))
  return [
    {
      q: `Is ${brand.name} available in ${metro.label}?`,
      a: `Yes. ${status.headline} ${status.body}`,
    },
    {
      q: `I live in ${neighbor.name}. Will I see people in ${metro.name}?`,
      a: `Yes, by default. ${brand.name} measures distance between city centers, and the default distance is ${DEFAULT_DISTANCE_MI} miles. ${neighbor.name} is about ${neighborMiles} miles from ${metro.name}. You can set your distance anywhere from ${MIN_DISTANCE_MI} to ${MAX_DISTANCE_MI} miles.`,
    },
    {
      q: `Is ${brand.name} free in ${metro.name}?`,
      a: `Yes. Creating a profile, ${brand.signatureFeature} scores, three daily picks, liking, matching and messaging are free, with a daily allowance of likes. ${brand.premiumName} and ${brand.selectName} are optional, and every safety tool is free for everyone.`,
    },
    {
      q: `Does ${brand.name} share my location?`,
      a: `No. You choose a city, and other members see that city and a rounded distance. ${brand.name} never stores your exact location.`,
    },
  ]
}

export function MetroPage({ metro }: { metro: Metro }) {
  const status = launchStatus(metro)
  const others = otherMetros(metro)
  const steps = [
    {
      icon: BadgeCheck,
      title: 'Verified people nearby',
      body: `Join from ${metro.name} or any of about ${roughly(metro.placesInRange)} nearby places. Every photo is reviewed, and a quick selfie check earns the Verified badge.`,
    },
    {
      icon: VennIcon,
      title: 'A score, with reasons',
      body: `Everyone within your distance shows a ${brand.signatureFeature} score from 0 to 100 and the reasons behind it. Filter by what people are looking for, free.`,
    },
    {
      icon: MoonStar,
      title: 'Today’s Kismet at midnight',
      body: `Around midnight in ${metro.name}, a fresh short list of your strongest matches within your distance. Nobody repeats within a week.`,
    },
    {
      icon: CalendarHeart,
      title: 'A real first date',
      body: 'Like a photo or prompt with a comment, so the first message is about something. Then plan something easy and public.',
    },
  ]

  return (
    <>
      <DatingHero
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Dating', href: '/dating' },
          { name: metro.name, href: `/dating/${metro.slug}` },
        ]}
        pill={
          <>
            <span className="bg-brand-400 animate-pulse-glow size-2 rounded-full" aria-hidden />
            {status.pill}
          </>
        }
        title={
          <>
            Dating in {metro.name}, <span className="text-brand-400">without the guesswork.</span>
          </>
        }
        intro={`See what people around ${metro.name} are looking for, where they stand on kids and what you share, before you match.`}
        primary={{ href: '/signup', label: `Join free in ${metro.name}` }}
        secondary={{ href: '#how-it-works', label: 'How it works here' }}
      >
        <RadiusMap metro={metro} />
      </DatingHero>

      <section id="how-it-works" aria-labelledby="metro-steps" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:py-28">
          <SectionHeading
            id="metro-steps"
            eyebrow={`How ${brand.name} works in ${metro.name}`}
            title="Four steps from a profile to a first date."
          />
          <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <li
                key={title}
                className="bg-card flex flex-col rounded-[1.75rem] border p-6 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-primary/10 text-link flex size-11 items-center justify-center rounded-2xl">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span
                    aria-hidden
                    className="font-display text-muted-foreground/60 text-3xl font-semibold tabular-nums"
                  >
                    {i + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-extrabold">
                  <span className="sr-only">Step {i + 1}: </span>
                  {title}
                </h3>
                <p className="text-muted-foreground mt-2 leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="metro-range" className="bg-muted/40 border-y">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:py-28 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <SectionHeading id="metro-range" eyebrow="Launch status" title={status.headline} intro={status.body} />
            <div className="bg-card mt-8 rounded-[1.75rem] border p-6">
              <h3 className="flex items-center gap-2 text-lg font-extrabold">
                <MapPin aria-hidden className="text-link size-5" /> How distance works
              </h3>
              <p className="text-muted-foreground mt-2 leading-relaxed">
                You pick a city, never a pin. {brand.name} measures from city center to city center and shows a rounded
                distance. The default is {DEFAULT_DISTANCE_MI} miles, and you can set anything from {MIN_DISTANCE_MI} to{' '}
                {MAX_DISTANCE_MI}.
              </p>
            </div>
          </div>
          <div>
            <h3 className="text-xl font-extrabold">In range of {metro.name} by default</h3>
            <p className="text-muted-foreground mt-1 text-sm">
              The largest of about {roughly(metro.placesInRange)} places in {brand.name}’s city list within{' '}
              {DEFAULT_DISTANCE_MI} miles.
            </p>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {metro.nearby.map((place) => {
                const km = distanceKm(metro, place)
                return (
                  <li key={place.id} className="bg-card rounded-2xl border px-4 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-bold">{place.name}</span>
                      <span className="text-muted-foreground shrink-0 text-sm tabular-nums">
                        about {toMiles(km)} mi
                      </span>
                    </div>
                    <span aria-hidden className="bg-muted mt-2 block h-1 overflow-hidden rounded-full">
                      <span
                        className="bg-primary/70 block h-full rounded-full"
                        style={{ width: `${Math.min(100, (km / DEFAULT_DISTANCE_KM) * 100)}%` }}
                      />
                    </span>
                  </li>
                )
              })}
            </ul>
            {others.length ? (
              <p className="text-muted-foreground mt-6 text-sm leading-relaxed">
                Want a wider net?{' '}
                {others.map(({ metro: other, miles }, i) => (
                  <span key={other.slug}>
                    <Link
                      href={`/dating/${other.slug}`}
                      className="text-link font-semibold underline underline-offset-4"
                    >
                      {other.name}
                    </Link>{' '}
                    is about {miles} miles away{i < others.length - 1 ? ', ' : '. '}
                  </span>
                ))}
                Raise your distance to include {others.length > 1 ? 'them' : 'it'}.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <SamePagePanel
        intro={`Chemistry is for the date. Whether you want the same things shouldn’t be a mystery, in ${metro.name} or anywhere else. ${brand.signatureFeature} compares what matters most and shows its work.`}
      />

      <TrustGrid place={metro.name} />

      <GuidesGrid slugs={METRO_GUIDES} title="Before your first date." />

      <FaqList items={metroFaq(metro)} title={`Dating in ${metro.name}, answered.`} />

      <ExploreDating current={metro} />

      <FinalCta
        title={
          <>
            Meet someone in {metro.name} who <span className="text-brand-400">wants what you want.</span>
          </>
        }
        body="Say what you’re looking for, see who’s on the same page, and skip the guessing."
      />
    </>
  )
}
