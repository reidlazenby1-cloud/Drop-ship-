'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ShowcaseAvatar } from '@/components/marketing/landing/same-page-card'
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

/** Interactive Same Page preview: change your answers, watch three example scores move. Same math as the app. */
export function SamePageDemo() {
  const [goal, setGoal] = useState<RelationshipGoal>(SHOWCASE_YOU.looking_for)
  const [kids, setKids] = useState<KidsPlan | null>(SHOWCASE_YOU.kids)
  const [drinking, setDrinking] = useState<Habit | null>(SHOWCASE_YOU.drinking)
  const [smoking, setSmoking] = useState<Habit | null>(SHOWCASE_YOU.smoking)
  const [interests, setInterests] = useState<string[]>([...SHOWCASE_YOU.interests])

  const results = useMemo(() => {
    const me = { ...SHOWCASE_YOU, looking_for: goal, kids, drinking, smoking, interests }
    return SHOWCASE_PEOPLE.map((person) => ({ person, ...showcaseScore(me, person) }))
  }, [goal, kids, drinking, smoking, interests])
  const best = results.reduce((a, b) => (b.score.total > a.score.total ? b : a))

  return (
    <div className="bg-card min-w-0 rounded-[2rem] border p-5 shadow-[var(--shadow-card)] sm:p-6">
      <p className="text-link text-xs font-extrabold tracking-[0.16em] uppercase">Try it</p>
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

      <div className="border-border mt-6 border-t pt-5">
        <p className="sr-only" aria-live="polite">
          Best match: {best.person.name}, {best.score.total} out of 100.
        </p>
        <ul className="grid gap-3">
          {results.map(({ person, score, reasons }) => {
            const tier = scoreTier(score.total)
            return (
              <li key={person.name} className="bg-background rounded-3xl border p-4">
                <div className="flex items-center gap-3 [--avatar-ring:transparent]">
                  <ShowcaseAvatar person={person} className="size-12 text-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">
                      {person.name}, {person.age}
                      <span className="text-muted-foreground font-semibold"> · {person.city}</span>
                    </p>
                    <p className="text-muted-foreground truncate text-sm">
                      {GOALS[person.looking_for].emoji} {GOALS[person.looking_for].short}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl leading-none font-semibold tabular-nums">{score.total}</p>
                    <p
                      className={cn(
                        'mt-1 text-xs font-bold',
                        tier.tone === 'brand' ? 'text-link' : 'text-muted-foreground',
                      )}
                    >
                      {tier.label}
                    </p>
                  </div>
                </div>
                <div className="bg-muted mt-3 h-2 overflow-hidden rounded-full">
                  <span
                    className="bg-primary block h-full rounded-full transition-[width] duration-500 ease-out"
                    style={{ width: `${score.total}%` }}
                  />
                </div>
                <ul className="mt-3 grid gap-1 text-sm">
                  {reasons.length ? (
                    reasons.slice(0, 2).map((reason) => (
                      <li key={reason} className="flex items-start gap-2">
                        <Heart className="text-primary mt-0.5 size-3.5 shrink-0 fill-current" aria-hidden />
                        {reason}
                      </li>
                    ))
                  ) : (
                    <li className="text-muted-foreground">Not much overlap. That&apos;s worth knowing up front.</li>
                  )}
                </ul>
              </li>
            )
          })}
        </ul>
        <Button asChild size="lg" className="mt-5 w-full">
          <Link href="/signup">
            See your real matches <ArrowRight />
          </Link>
        </Button>
        <p className="text-muted-foreground mt-3 text-center text-xs">Example profiles. Same math as the app.</p>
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
