'use client'

import { useRef } from 'react'
import { cn } from '@/lib/utils'
import type { DobParts } from '@/lib/dates'

const FIELDS: { key: keyof DobParts; label: string; placeholder: string; max: number; width: string }[] = [
  { key: 'month', label: 'Month', placeholder: 'MM', max: 2, width: 'w-20' },
  { key: 'day', label: 'Day', placeholder: 'DD', max: 2, width: 'w-20' },
  { key: 'year', label: 'Year', placeholder: 'YYYY', max: 4, width: 'w-28' },
]

/** Segmented MM / DD / YYYY input with auto-advance. Faster than any date picker for a birthday. */
export function DobInput({
  value,
  onChange,
  invalid,
  disabled,
  autoFocus,
}: {
  value: DobParts
  onChange: (value: DobParts) => void
  invalid?: boolean
  disabled?: boolean
  autoFocus?: boolean
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([])

  return (
    <fieldset className="flex items-end gap-3" disabled={disabled}>
      <legend className="sr-only">Date of birth</legend>
      {FIELDS.map((field, index) => (
        <label key={field.key} className="flex flex-col gap-1.5">
          <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">{field.label}</span>
          <input
            ref={(el) => {
              refs.current[index] = el
            }}
            inputMode="numeric"
            autoComplete={field.key === 'month' ? 'bday-month' : field.key === 'day' ? 'bday-day' : 'bday-year'}
            autoFocus={autoFocus && index === 0}
            aria-invalid={invalid || undefined}
            placeholder={field.placeholder}
            maxLength={field.max}
            value={value[field.key]}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, field.max)
              onChange({ ...value, [field.key]: digits })
              if (digits.length === field.max && index < FIELDS.length - 1) refs.current[index + 1]?.focus()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !value[field.key] && index > 0) refs.current[index - 1]?.focus()
            }}
            className={cn(
              'border-input bg-card font-display placeholder:text-muted-foreground/40 focus:border-ring aria-invalid:border-destructive h-16 rounded-2xl border-2 text-center text-3xl font-extrabold tracking-wider tabular-nums focus:outline-none',
              field.width,
            )}
          />
        </label>
      ))}
    </fieldset>
  )
}
