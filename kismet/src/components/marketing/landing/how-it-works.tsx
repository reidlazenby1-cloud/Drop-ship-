import Link from 'next/link'
import { ArrowRight, Lock, MoonStar } from 'lucide-react'
import { SamePageOrb } from '@/components/cards/same-page-orb'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { ShowcaseAvatar } from '@/components/marketing/landing/showcase-avatar'
import { SectionHeading } from '@/components/marketing/section-heading'
import { brand } from '@/config/brand'
import { SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseScore } from '@/config/showcase'
import { cn } from '@/lib/utils'

const maya = SHOWCASE_PEOPLE[0]!
const mayaScore = showcaseScore(SHOWCASE_YOU, maya)

/** Small product vignettes, built from the real components so they always look like the app. */
function VerifiedVisual() {
  return (
    <div className="bg-background w-full rounded-2xl border p-3.5">
      <div className="flex items-center gap-3 [--avatar-ring:transparent]">
        <ShowcaseAvatar person={maya} className="size-11 text-lg" />
        <div className="min-w-0">
          <p className="flex items-center gap-1 font-extrabold">
            {maya.name}, {maya.age} <VerifiedBadge />
          </p>
          <p className="text-muted-foreground text-xs leading-snug">Selfie matched to her photos</p>
        </div>
      </div>
      <p className="bg-muted mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold">
        <span aria-hidden>✌️</span> Random pose
      </p>
    </div>
  )
}

/** The short reasons fit the narrow card; the full list lives in the demo further down. */
const SHORT_REASONS = mayaScore.reasons.filter((r) => r.length <= 22).slice(0, 3)

function ScoreVisual() {
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <SamePageOrb value={mayaScore.score.total} label="match" size="md" className="shadow-lg" />
      <ul className="flex min-w-0 flex-wrap gap-1.5 text-xs font-bold">
        {SHORT_REASONS.map((reason) => (
          <li key={reason} className="bg-background rounded-full border px-2.5 py-1">
            {reason}
          </li>
        ))}
      </ul>
    </div>
  )
}

function PicksVisual() {
  return (
    <div className="w-full">
      <p className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase">
        <MoonStar aria-hidden className="size-3.5" /> New at midnight
      </p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <div className="bg-background flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl border [--avatar-ring:transparent]">
          <ShowcaseAvatar person={maya} className="size-10 text-base" />
          <span className="font-display text-link text-lg leading-none font-semibold tabular-nums">
            {mayaScore.score.total}
          </span>
        </div>
        {['linear-gradient(135deg,#34d399,#3b82f6)', 'linear-gradient(135deg,#f5b70a,#f43f68)'].map((tint, i) => (
          <div
            key={tint}
            className="bg-background relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-2xl border"
          >
            <span
              aria-hidden
              className="absolute inset-3 rounded-full opacity-60 blur-lg"
              style={{ backgroundImage: tint }}
            />
            <span className="glass relative flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-extrabold">
              <Lock aria-hidden className="size-3" /> {i === 0 ? 'Plus' : 'Select'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function DateVisual() {
  return (
    <div className="grid w-full gap-2">
      <div className="bg-background rounded-2xl border p-3">
        <p className="text-muted-foreground text-[10px] font-extrabold tracking-wider uppercase">My ideal first date</p>
        <p className="font-display mt-0.5 leading-snug font-medium">{maya.prompt.answer}</p>
      </div>
      <p className="bg-primary text-primary-foreground justify-self-end rounded-2xl rounded-br-md px-3 py-2 text-sm font-bold">
        Okay, but which taco place?
      </p>
    </div>
  )
}

const STEPS = [
  {
    title: 'Real, verified people',
    body: 'Every photo is reviewed before anyone sees it. Take a selfie with a random pose, a person checks it against your photos, and you get the Verified badge. The selfie is deleted after review.',
    visual: <VerifiedVisual />,
  },
  {
    title: 'A score, with reasons',
    body: `Every profile shows a ${brand.signatureFeature} score from 0 to 100 and the plain-English reasons behind it. You know why before you like.`,
    visual: <ScoreVisual />,
  },
  {
    title: 'Today’s Kismet',
    body: 'Each day at midnight, a short list of your strongest matches nearby. Three free, six with Plus, ten with Select, and nobody repeats within a week.',
    visual: <PicksVisual />,
  },
  {
    title: 'Real dates',
    body: 'Like a photo or a prompt with a comment, so the first message is already about something. Then plan something easy.',
    visual: <DateVisual />,
    link: { href: '/guides/first-date-ideas', label: 'First date ideas' },
  },
]

/** The product in four steps, from a verified profile to a first date. */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
        <SectionHeading
          eyebrow={`How ${brand.name} works`}
          title="From hello to a real date, without the guessing."
          intro="Four steps, each built so you know where you stand before you spend an evening finding out."
        />
        <ol className="relative mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          <span
            aria-hidden
            className="via-border absolute top-5 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-transparent to-transparent lg:block"
          />
          {STEPS.map((step, i) => (
            <li key={step.title} className="relative flex flex-col">
              <span
                aria-hidden
                className={cn(
                  'bg-background text-link font-display relative z-10 flex size-10 items-center justify-center self-start rounded-full border text-lg font-semibold tabular-nums lg:self-center',
                  i === 0 && 'border-primary/40',
                )}
              >
                {i + 1}
              </span>
              <div className="bg-card mt-4 flex flex-1 flex-col rounded-[1.75rem] border p-5 shadow-[var(--shadow-card)] sm:p-6">
                <div className="bg-muted/50 flex min-h-44 items-center rounded-2xl p-4">{step.visual}</div>
                <h3 className="mt-6 text-xl font-extrabold">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="text-muted-foreground mt-2 text-[15px] leading-relaxed">{step.body}</p>
                {step.link ? (
                  <Link
                    href={step.link.href}
                    className="text-link mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold hover:underline"
                  >
                    {step.link.label} <ArrowRight aria-hidden className="size-4" />
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
