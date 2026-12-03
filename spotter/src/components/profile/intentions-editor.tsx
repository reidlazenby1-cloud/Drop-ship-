'use client'

import { useId } from 'react'
import { Check } from 'lucide-react'
import {
  DRINKING,
  GOALS,
  GOAL_ORDER,
  HABIT_ORDER,
  KIDS,
  KIDS_ORDER,
  SMOKING,
  type Habit,
  type KidsPlan,
  type RelationshipGoal,
} from '@/lib/compat'
import { cn } from '@/lib/utils'

export type IntentionsDraft = {
  looking_for: RelationshipGoal | null
  kids: KidsPlan | null
  drinking: Habit | null
  smoking: Habit | null
}

/** Only what you're looking for is required; the rest sharpen your matches when you share them. */
export function isIntentionsComplete(d: IntentionsDraft) {
  return d.looking_for !== null
}

export function emptyIntentions(): IntentionsDraft {
  return { looking_for: null, kids: null, drinking: null, smoking: null }
}

/** Same Page setup: what you're looking for, plus kids, drinking and smoking. */
export function IntentionsEditor({
  value,
  onChange,
}: {
  value: IntentionsDraft
  onChange: (value: IntentionsDraft) => void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby={`${id}-goal`}>
        <h3 id={`${id}-goal`} className="mb-3 text-lg font-extrabold">
          What are you looking for?
        </h3>
        <div className="grid gap-2">
          {GOAL_ORDER.map((goal) => {
            const selected = value.looking_for === goal
            return (
              <button
                key={goal}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ ...value, looking_for: goal })}
                className={cn(
                  'flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition active:scale-[0.99]',
                  selected ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-foreground/30',
                )}
              >
                <span aria-hidden className="text-2xl">
                  {GOALS[goal].emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{GOALS[goal].label}</span>
                  <span className="text-muted-foreground block text-sm">{GOALS[goal].hint}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition',
                    selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                  )}
                >
                  {selected ? <Check className="size-3.5" strokeWidth={3} /> : null}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <p className="text-muted-foreground -mb-4 text-sm">
        The rest is optional, but each answer sharpens your matches. Tap again to clear.
      </p>

      <OptionGroup
        title="Kids"
        options={KIDS_ORDER.map((k) => ({ value: k, label: KIDS[k].label }))}
        value={value.kids}
        onChange={(kids) => onChange({ ...value, kids })}
        columns="grid-cols-2"
      />
      <OptionGroup
        title="Drinking"
        options={HABIT_ORDER.map((h) => ({ value: h, label: DRINKING[h].option }))}
        value={value.drinking}
        onChange={(drinking) => onChange({ ...value, drinking })}
        columns="grid-cols-3"
      />
      <OptionGroup
        title="Smoking"
        options={HABIT_ORDER.map((h) => ({ value: h, label: SMOKING[h].option }))}
        value={value.smoking}
        onChange={(smoking) => onChange({ ...value, smoking })}
        columns="grid-cols-3"
      />
    </div>
  )
}

function OptionGroup<T extends string>({
  title,
  options,
  value,
  onChange,
  columns,
}: {
  title: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T | null) => void
  columns: string
}) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-3 text-lg font-extrabold">
        {title}
      </h3>
      <div className={cn('grid gap-2', columns)}>
        {options.map((option) => {
          const selected = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? null : option.value)}
              className={cn(
                'min-h-12 rounded-2xl border-2 px-3 py-2.5 text-sm font-bold transition active:scale-[0.98]',
                selected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-foreground/30',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </section>
  )
}
