import Link from 'next/link'
import {
  ArrowRight,
  Ban,
  BadgeCheck,
  Camera,
  Check,
  Eye,
  Flag,
  MapPin,
  MessageSquareLock,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ShowcaseAvatar } from '@/components/marketing/landing/showcase-avatar'
import { SectionHeading } from '@/components/marketing/section-heading'
import { brand } from '@/config/brand'
import { SHOWCASE_PEOPLE } from '@/config/showcase'

const maya = SHOWCASE_PEOPLE[0]!

const VERIFY_STEPS = [
  'A random pose on the live camera, so it can’t be an old photo',
  'A person compares it side by side with your profile photos',
  'The selfie is deleted once it’s reviewed',
]

const FREE_TOOLS = [
  { icon: Flag, text: 'Report or block from any profile or chat' },
  { icon: Ban, text: 'Blocking is total: you vanish from each other' },
  { icon: Camera, text: 'Every photo reviewed before anyone sees it' },
  { icon: Eye, text: 'Every report read by a person' },
  { icon: MapPin, text: 'City-level location, distances rounded' },
  { icon: ShieldCheck, text: 'A first-date safety checklist with your first match' },
]

/** Trust: verification, first-message filters and safety tools, all free. On ink, so it reads as a promise. */
export function TrustSection() {
  return (
    <section
      id="safety"
      aria-labelledby="trust-title"
      className="dark grain bg-ink-950 text-ink-50 relative scroll-mt-20 overflow-hidden border-y border-white/5"
    >
      <div
        aria-hidden
        className="bg-azure/10 pointer-events-none absolute -top-40 -left-40 size-[34rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden
        className="bg-brand-600/20 pointer-events-none absolute -right-48 -bottom-48 size-[38rem] rounded-full blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-5 py-24 sm:py-32">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="trust-title"
            tone="inverse"
            eyebrow="Trust and safety"
            title="Real people. Safe by default."
            intro={`Safety is never a paid feature on ${brand.name}. Everything on this page is free, for everyone.`}
          />
          <Button
            asChild
            variant="ghost"
            className="text-ink-50 self-start border border-white/15 hover:bg-white/10 md:self-auto"
          >
            <Link href="/safety">
              Safety center <ArrowRight />
            </Link>
          </Button>
        </div>

        <div className="mt-14 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <article className="glass flex flex-col rounded-[2rem] p-6 sm:p-8 lg:row-span-2">
            <div className="flex items-center gap-4">
              <span className="bg-azure/15 flex size-14 items-center justify-center rounded-2xl">
                <BadgeCheck aria-hidden strokeWidth={2.25} className="fill-azure size-8 stroke-white" />
              </span>
              <div>
                <h3 className="text-2xl font-extrabold">Selfie verification</h3>
                <p className="text-ink-300 text-sm">Optional, free and checked by a person</p>
              </div>
            </div>
            <ol className="mt-8 grid gap-3">
              {VERIFY_STEPS.map((step, i) => (
                <li key={step} className="flex gap-4 rounded-2xl bg-white/[0.05] p-4">
                  <span className="font-display text-brand-300 text-xl leading-none font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  <span className="text-ink-100">{step}</span>
                </li>
              ))}
            </ol>
            <p className="text-ink-300 mt-6 leading-relaxed">
              Pass, and the Verified badge shows on your card and in every chat. Anyone can filter to Verified people
              only, at no cost, and verified profiles get a small lift in discovery.
            </p>
            <div aria-hidden className="mt-auto grid gap-3 pt-8 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-4 [--avatar-ring:transparent]">
                <ShowcaseAvatar person={maya} className="size-11 text-lg" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-extrabold">
                    {maya.name}, {maya.age}
                    <BadgeCheck strokeWidth={2.25} className="fill-azure size-4 stroke-white" />
                  </p>
                  <p className="text-ink-400 text-xs">Photo verified</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.05] p-4">
                <div>
                  <p className="font-extrabold">Verified only</p>
                  <p className="text-ink-400 text-xs">Filter, free for everyone</p>
                </div>
                <span className="bg-primary flex h-7 w-12 shrink-0 items-center justify-end rounded-full p-1">
                  <span className="size-5 rounded-full bg-white shadow" />
                </span>
              </div>
            </div>
          </article>

          <article className="glass rounded-[2rem] p-6 sm:p-8">
            <h3 className="flex items-center gap-3 text-2xl font-extrabold">
              <MessageSquareLock aria-hidden className="text-brand-400 size-6" /> First-message filters
            </h3>
            <p className="text-ink-300 mt-3 leading-relaxed">
              Until someone replies, a first message can’t carry links, phone numbers, email addresses, profanity or
              photos. It shuts the door on the usual scam openers, and opens up once you answer.
            </p>
            <figure aria-label="Example: an opener with a phone number is held back" className="mt-6 grid gap-2">
              <p className="justify-self-end rounded-2xl rounded-br-md bg-white/10 px-3.5 py-2 text-sm font-semibold">
                Hey! Text me instead: <span className="tracking-widest">•••-•••-••••</span>
              </p>
              <figcaption className="text-brand-200 bg-brand-500/15 justify-self-end rounded-full px-3 py-1 text-xs font-bold">
                Openers can’t include contact details
              </figcaption>
            </figure>
          </article>

          <article className="glass rounded-[2rem] p-6 sm:p-8">
            <h3 className="flex items-center gap-3 text-2xl font-extrabold">
              <ShieldCheck aria-hidden className="text-brand-400 size-6" /> Free for everyone
            </h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {FREE_TOOLS.map(({ icon: Icon, text }) => (
                <li key={text} className="text-ink-100 flex gap-3 text-[15px]">
                  <Icon aria-hidden className="text-brand-400 mt-0.5 size-4.5 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
            <p className="text-ink-400 mt-5 flex items-start gap-2 text-xs">
              <Check aria-hidden className="mt-px size-3.5 shrink-0" /> {brand.name} does not run criminal background
              checks. Meet in public and tell a friend.
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}
