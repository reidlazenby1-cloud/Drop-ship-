'use client'

import { useId, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Choice<T extends string> = { value: T; label: string; hint?: string; emoji?: string }

/** Native radios and checkboxes under the cards: arrow keys, Space and screen readers work as they should. */
const card =
  'group relative flex cursor-pointer select-none items-center gap-3 rounded-2xl border-2 px-4 transition active:scale-[0.99] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring'
const idle = 'border-border bg-card hover:border-foreground/30'
const chosenSoft = 'has-[input:checked]:border-primary has-[input:checked]:bg-primary/10'
const chosenSolid =
  'has-[input:checked]:border-primary has-[input:checked]:bg-primary has-[input:checked]:text-primary-foreground'

function Mark({ shape }: { shape: 'circle' | 'square' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'border-foreground/25 group-has-[input:checked]:border-primary group-has-[input:checked]:bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center border-2 transition',
        shape === 'circle' ? 'rounded-full' : 'rounded-lg',
      )}
    >
      <Check className="size-3.5 opacity-0 transition group-has-[input:checked]:opacity-100" strokeWidth={3} />
    </span>
  )
}

/**
 * One answer from a list. `noneLabel` adds an explicit "prefer not to say" choice (value null), so an
 * optional answer can be taken back without a hidden "tap again to clear".
 */
export function RadioCards<T extends string>({
  legend,
  legendClassName,
  options,
  value,
  onChange,
  noneLabel,
  layout = 'list',
  describedBy,
}: {
  legend: ReactNode
  legendClassName?: string
  options: Choice<T>[]
  value: T | null
  onChange: (value: T | null) => void
  noneLabel?: string
  /** list: full-width rows with hints; grid-2 / grid-3: compact tiles. */
  layout?: 'list' | 'grid-2' | 'grid-3'
  describedBy?: string
}) {
  const name = useId()
  const compact = layout !== 'list'
  const all: (Choice<T> & { none?: boolean })[] = noneLabel
    ? [...options, { value: '' as T, label: noneLabel, none: true }]
    : options
  return (
    <fieldset aria-describedby={describedBy}>
      <legend className={cn('mb-3 text-lg font-extrabold', legendClassName)}>{legend}</legend>
      <div className={cn('grid gap-2', layout === 'grid-2' && 'grid-cols-2', layout === 'grid-3' && 'grid-cols-3')}>
        {all.map((option) => {
          const checked = option.none ? value === null : value === option.value
          return (
            <label
              key={option.none ? '__none' : option.value}
              className={cn(
                card,
                compact ? cn('min-h-14 justify-center text-center', chosenSolid) : cn('min-h-16 py-3', chosenSoft),
                idle,
                option.none && compact && 'col-span-full min-h-12 border-dashed',
                option.none && !compact && 'min-h-12 border-dashed',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.none ? null : option.value)}
                className="sr-only"
              />
              {option.emoji ? (
                <span aria-hidden className="text-2xl">
                  {option.emoji}
                </span>
              ) : null}
              <span className={cn('min-w-0', !compact && 'flex-1')}>
                <span
                  className={cn(
                    'block',
                    compact ? 'text-[15px] font-bold' : 'font-extrabold',
                    option.none && 'text-muted-foreground font-bold group-has-[input:checked]:text-inherit',
                  )}
                >
                  {option.label}
                </span>
                {option.hint && !compact ? (
                  <span className="text-muted-foreground block text-sm">{option.hint}</span>
                ) : null}
              </span>
              {compact ? null : <Mark shape="circle" />}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Any number of answers from a list. */
export function CheckCards<T extends string>({
  legend,
  options,
  value,
  onChange,
  footer,
  describedBy,
}: {
  legend: ReactNode
  options: Choice<T>[]
  value: T[]
  onChange: (value: T[]) => void
  footer?: ReactNode
  describedBy?: string
}) {
  return (
    <fieldset aria-describedby={describedBy}>
      <legend className="mb-3 text-lg font-extrabold">{legend}</legend>
      <div className="grid gap-2">
        {options.map((option) => {
          const checked = value.includes(option.value)
          return (
            <label key={option.value} className={cn(card, 'min-h-14 py-2.5 font-bold', idle, chosenSoft)}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onChange(checked ? value.filter((v) => v !== option.value) : [...value, option.value])}
                className="sr-only"
              />
              <span className="flex-1">{option.label}</span>
              <Mark shape="square" />
            </label>
          )
        })}
      </div>
      {footer}
    </fieldset>
  )
}
