'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ShowcaseAvatar } from '@/components/marketing/landing/showcase-avatar'
import { SamePageVenn } from '@/components/marketing/same-page-venn'
import { brand } from '@/config/brand'
import {
  DRINKING,
  GOALS,
  GOAL_ORDER,
  HABIT_ORDER,
  KIDS,
  KIDS_ORDER,
  SMOKING,
  scoreTier,
  type Habit,
  type KidsPlan,
  type RelationshipGoal,
} from '@/lib/compat'
import { SHOWCASE_INTERESTS, SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseScore } from '@/config/showcase'
import { cn } from '@/lib/utils'

const INTERESTS = Object.keys(SHOWCASE_INTERESTS).filter((id) => id !== 'cats' && id !== 'baking')
const MAX_INTERESTS = 6

/**
 * Interactive Same Page preview: change your answers and watch the two circles slide together or apart for
 * three example people. Same math as the app. Pick a person to see them up close.
 */
export function SamePageDemo() {
  const [goal, setGoal] = useState<RelationshipGoal>(SHOWCASE_YOU.looking_for)
  const [kids, setKids] = useState<KidsPlan | null>(SHOWCASE_YOU.kids)
  const [drinking, setDrinking] = useState<Habit | null>(SHOWCASE_YOU.drinking)
  const [smoking, setSmoking] = useState<Habit | null>(SHOWCASE_YOU.smoking)
  const [interests, setInterests] = useState<string[]>([...SHOWCASE_YOU.interests])
  const [focus, setFocus] = useState(0)

  const results = useMemo(() => {
    const me = { ...SHOWCASE_YOU, looking_for: goal, kids, drinking, smoking, interests }
    return SHOWCASE_PEOPLE.map((person) => ({ person, ...showcaseScore(me, person) }))
  }, [goal, kids, drinking, smoking, interests])
  const focused = results[focus]!
  const tier = scoreTier(focused.score.total)

  return (
    <div className="bg-card min-w-0 rounded-[2rem] border p-5 shadow-[var(--shadow-card)] sm:p-7">
      <p className="text-link text-xs font-extrabold tracking-[0.18em] uppercase">Try it</p>
      <h3 className="font-display mt-1 text-3xl leading-tight font-semibold">Your answers</h3>

      <div className="mt-5 grid gap-5">
        <Group label="Looking for">
          {GOAL_ORDER.map((g) => (
            <Option key={g} selected={goal === g} onClick={() => setGoal(g)}>
              <span aria-hidden>{GOALS[g].emoji}</span> {GOALS[g].short}
            </Option>
          ))}
        </Group>
        <Group label="Kids">
          {KIDS_ORDER.map((k) => (
            <Option key={k} selected={kids === k} onClick={() => setKids(kids === k ? null : k)}>
              {KIDS[k].label}
            </Option>
          ))}
        </Group>
        <div className="grid gap-5 sm:grid-cols-2">
          <Group label="Drinking">
            {HABIT_ORDER.map((h) => (
              <Option key={h} selected={drinking === h} onClick={() => setDrinking(drinking === h ? null : h)}>
                {DRINKING[h].option}
              </Option>
            ))}
          </Group>
          <Group label="Smoking">
            {HABIT_ORDER.map((h) => (
              <Option key={h} selected={smoking === h} onClick={() => setSmoking(smoking === h ? null : h)}>
                {SMOKING[h].option}
              </Option>
            ))}
          </Group>
        </div>
        <Group label={`Into (up to ${MAX_INTERESTS})`}>
          {INTERESTS.map((id) => {
            const selected = interests.includes(id)
            return (
              <Option
                key={id}
                selected={selected}
                disabled={!selected && interests.length >= MAX_INTERESTS}
                onClick={() => setInterests(selected ? interests.filter((i) => i !== id) : [...interests, id])}
              >
                <span aria-hidden>{SHOWCASE_INTERESTS[id]!.emoji}</span> {SHOWCASE_INTERESTS[id]!.label}
              </Option>
            )
          })}
        </Group>
      </div>

      <div className="border-border mt-7 border-t pt-6">
        <p className="sr-only" aria-live="polite">
          {focused.person.name}: {focused.score.total} out of 100, {tier.label}.
        </p>

        <div className="dark:bg-ink-950/60 bg-muted/60 relative overflow-hidden rounded-[1.75rem] px-4 pt-4 pb-5">
          <SamePageVenn
            value={focused.score.total}
            people={[SHOWCASE_YOU, focused.person]}
            className="mx-auto max-w-sm"
          />
          <p className="font-display -mt-1 text-center text-2xl font-semibold">{tier.label}</p>
          <ul className="mx-auto mt-3 grid min-h-[3.25rem] max-w-sm content-start gap-1 text-sm">
            {focused.reasons.length ? (
              focused.reasons.slice(0, 2).map((reason) => (
                <li key={reason} className="flex items-start justify-center gap-2 text-center">
                  <Heart className="text-primary mt-0.5 size-3.5 shrink-0 fill-current" aria-hidden />
                  {reason}
                </li>
              ))
            ) : (
              <li className="text-muted-foreground text-center">Not much overlap. Worth knowing up front.</li>
            )}
          </ul>
        </div>

        <div role="group" aria-label="Compare with" className="mt-3 grid grid-cols-1 gap-2">
          {results.map(({ person, score }, i) => {
            const t = scoreTier(score.total)
            return (
              <button
                key={person.name}
                type="button"
                aria-pressed={focus === i}
                onClick={() => setFocus(i)}
                className={cn(
                  'flex min-w-0 items-center gap-3 rounded-3xl border-2 p-3 text-left transition-colors [--avatar-ring:transparent]',
                  focus === i ? 'border-primary bg-primary/[0.06]' : 'bg-background hover:border-foreground/25',
                )}
              >
                <ShowcaseAvatar person={person} className="size-11 text-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">
                    {person.name}, {person.age}
                  </span>
                  <span className="text-muted-foreground block truncate text-sm">
                    {person.city} · {GOALS[person.looking_for].emoji} {GOALS[person.looking_for].short}
                  </span>
                </span>
                <SamePageVenn value={score.total} size="sm" className="hidden w-16 shrink-0 sm:block" />
                <span className="w-[5.5rem] shrink-0 text-right">
                  <span className="font-display block text-2xl leading-none font-semibold tabular-nums">
                    {score.total}
                  </span>
                  <span
                    className={cn(
                      'mt-1 block text-[11px] font-bold',
                      t.tone === 'brand' ? 'text-link' : 'text-muted-foreground',
                    )}
                  >
                    {t.label}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <Button asChild size="lg" className="mt-5 w-full">
          <Link href="/signup">
            See your real matches <ArrowRight />
          </Link>
        </Button>
        <p className="text-muted-foreground mt-3 text-center text-xs">
          Example profiles. Same math as the app. {brand.signatureFeature} never hides an answer behind the number.
        </p>
      </div>
    </div>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-extrabold">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

function Option({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'min-h-10 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition active:scale-[0.97] disabled:opacity-40',
        selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-background hover:border-foreground/30',
      )}
    >
      {children}
    </button>
  )
}
