import { Check } from 'lucide-react'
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
import type { Intent } from '@/config/dating'
import { compatBreakdown, GOAL_ORDER, GOALS, KIDS, KIDS_ORDER, kidsStance, type KidsPlan } from '@/lib/compat'

/** The goal scale, scored with the app's own math against someone who wants a long-term partner. */
function GoalScale() {
  const rows = GOAL_ORDER.map((goal) => ({
    goal,
    points: compatBreakdown(
      { goal: 'long_term', kids: null, drinking: null, smoking: null, interests: [] },
      { goal, kids: null, drinking: null, smoking: null, interests: [] },
    ).goal,
  }))
  return (
    <figure className="glass rounded-[2rem] p-5 sm:p-6">
      <p className="text-brand-300 text-xs font-extrabold tracking-[0.18em] uppercase">The “looking for” part</p>
      <p className="font-display mt-1 text-2xl font-semibold">How close is close enough?</p>
      <ul className="mt-5 grid gap-3">
        {rows.map(({ goal, points }) => (
          <li key={goal}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-bold">
                <span aria-hidden>{GOALS[goal].emoji}</span> {GOALS[goal].label}
              </span>
              <span className="font-display text-brand-300 text-lg font-semibold tabular-nums">{points}%</span>
            </div>
            <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/10">
              <span className="bg-brand-400 block h-full rounded-full" style={{ width: `${points}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="text-ink-300 mt-5 text-sm">
        Points on the “looking for” part of {brand.signatureFeature} (40% of the score) when you want a long-term
        partner. Same math as the app.
      </figcaption>
    </figure>
  )
}

const KID_GROUPS: { stance: 1 | 0 | -1; title: string }[] = [
  { stance: 1, title: 'Want kids' },
  { stance: 0, title: 'Open or not sure' },
  { stance: -1, title: 'Don’t want (more) kids' },
]

/** How the score groups the six kids answers, straight from the app's kidsStance(). */
function KidsGroups() {
  const groups = KID_GROUPS.map((g) => ({
    ...g,
    answers: KIDS_ORDER.filter((k: KidsPlan) => kidsStance(k) === g.stance),
  }))
  return (
    <figure className="glass rounded-[2rem] p-5 sm:p-6">
      <p className="text-brand-300 text-xs font-extrabold tracking-[0.18em] uppercase">Kids, in the score</p>
      <p className="font-display mt-1 text-2xl font-semibold">Six answers, three stances.</p>
      <ul className="mt-5 grid gap-3">
        {groups.map((group) => (
          <li key={group.title} className="rounded-2xl bg-white/[0.06] p-4">
            <p className="text-sm font-extrabold">{group.title}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {group.answers.map((k) => (
                <li key={k} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold">
                  {KIDS[k].label}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <figcaption className="text-ink-300 mt-5 text-sm">
        Same stance: full marks on the kids part of lifestyle. A clear yes and a clear no: zero. Open answers land in
        between.
      </figcaption>
    </figure>
  )
}

export function IntentPage({ intent }: { intent: Intent }) {
  return (
    <>
      <DatingHero
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Dating', href: '/dating' },
          { name: intent.name, href: `/dating/${intent.slug}` },
        ]}
        pill={intent.eyebrow}
        title={intent.title}
        intro={intent.intro}
        primary={{ href: '/signup', label: 'Join free' }}
        secondary={{ href: '#why', label: `Why ${brand.name}` }}
      >
        {intent.visual === 'goal-scale' ? <GoalScale /> : <KidsGroups />}
      </DatingHero>

      <section id="why" aria-labelledby="intent-points" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:py-28">
          <SectionHeading
            id="intent-points"
            eyebrow={`What’s different on ${brand.name}`}
            title="Built for knowing, not guessing."
          />
          <ul className="mt-12 grid gap-4 md:grid-cols-2">
            {intent.points.map((point) => (
              <li key={point.title} className="bg-card rounded-[1.75rem] border p-6 shadow-[var(--shadow-card)] sm:p-7">
                <span className="bg-primary/10 text-link flex size-10 items-center justify-center rounded-full">
                  <Check aria-hidden className="size-5" strokeWidth={2.6} />
                </span>
                <h3 className="mt-5 text-xl font-extrabold">{point.title}</h3>
                <p className="text-muted-foreground mt-2 leading-relaxed">{point.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SamePagePanel
        intro={`Every profile comes with a score from 0 to 100 and the plain-English reasons behind it. Skipped a question? It counts as neutral, never against you.`}
      />

      <TrustGrid />

      <GuidesGrid slugs={intent.guides} title="Guides worth reading first." />

      <FaqList items={intent.faq} title="Questions, answered." />

      <ExploreDating current={intent} />

      <FinalCta />
    </>
  )
}
