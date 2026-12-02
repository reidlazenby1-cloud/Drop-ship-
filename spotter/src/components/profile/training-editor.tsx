'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Wand2 } from 'lucide-react'
import { Chip } from '@/components/ui/misc'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import type { StyleOption } from '@/lib/data/catalog'
import {
  DAYS,
  DAYS_LONG,
  FOCUS,
  FOCUS_ORDER,
  LEVELS,
  LEVEL_ORDER,
  SPLIT_PRESETS,
  WINDOWS,
  WINDOW_ORDER,
  type TrainingFocus,
  type TrainingLevel,
  type TrainingWindow,
} from '@/lib/training'
import { cn } from '@/lib/utils'

export type TrainingDraft = {
  split: TrainingFocus[]
  window: TrainingWindow | null
  styles: string[]
  level: TrainingLevel | null
}

export function isTrainingComplete(d: TrainingDraft) {
  return (
    d.split.length === 7 &&
    d.split.some((f) => f !== 'rest') &&
    Boolean(d.window) &&
    Boolean(d.level) &&
    d.styles.length >= 1 &&
    d.styles.length <= 5
  )
}

export function emptyTraining(): TrainingDraft {
  return { split: ['rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'], window: null, styles: [], level: null }
}

/** Split Sync setup: a 7-day split builder plus when, how and how seriously you train. */
export function TrainingEditor({
  value,
  onChange,
  styles,
}: {
  value: TrainingDraft
  onChange: (value: TrainingDraft) => void
  styles: StyleOption[]
}) {
  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="mb-3 flex items-end justify-between">
          <h3 className="text-lg font-extrabold">Your weekly split</h3>
          <span className="text-muted-foreground text-xs font-semibold">Tap a day to change it</span>
        </div>
        <SplitBuilder value={value.split} onChange={(split) => onChange({ ...value, split })} />
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-bold tracking-wider uppercase">
            <Wand2 className="size-3.5" /> Presets
          </span>
          {SPLIT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange({ ...value, split: [...preset.split] })}
              className="bg-muted hover:bg-foreground/15 rounded-full px-3 py-1 text-xs font-bold transition"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-lg font-extrabold">When do you usually train?</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {WINDOW_ORDER.map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={value.window === w}
              onClick={() => onChange({ ...value, window: w })}
              className={cn(
                'rounded-2xl border-2 p-3 text-left transition active:scale-[0.98]',
                value.window === w
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-foreground/30',
              )}
            >
              <span className="block text-sm font-extrabold">{WINDOWS[w].label}</span>
              <span
                className={cn('text-xs', value.window === w ? 'text-primary-foreground/70' : 'text-muted-foreground')}
              >
                {WINDOWS[w].time}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-1 text-lg font-extrabold">How do you train?</h3>
        <p className="text-muted-foreground mb-3 text-sm">Pick up to 5.</p>
        <div className="flex flex-wrap gap-2">
          {styles.map((s) => {
            const selected = value.styles.includes(s.id)
            return (
              <Chip
                key={s.id}
                selected={selected}
                disabled={!selected && value.styles.length >= 5}
                onClick={() =>
                  onChange({
                    ...value,
                    styles: selected ? value.styles.filter((x) => x !== s.id) : [...value.styles, s.id],
                  })
                }
              >
                <span aria-hidden>{s.emoji}</span> {s.label}
              </Chip>
            )
          })}
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-lg font-extrabold">Experience</h3>
        <div className="grid grid-cols-2 gap-2">
          {LEVEL_ORDER.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={value.level === l}
              onClick={() => onChange({ ...value, level: l })}
              className={cn(
                'rounded-2xl border-2 p-3 text-left transition active:scale-[0.98]',
                value.level === l
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-foreground/30',
              )}
            >
              <span className="block text-sm font-extrabold">{LEVELS[l].label}</span>
              <span
                className={cn('text-xs', value.level === l ? 'text-primary-foreground/70' : 'text-muted-foreground')}
              >
                {LEVELS[l].hint}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

export function SplitBuilder({
  value,
  onChange,
}: {
  value: TrainingFocus[]
  onChange: (split: TrainingFocus[]) => void
}) {
  const [editing, setEditing] = useState<number | null>(null)
  return (
    <>
      <div className="grid grid-cols-7 gap-1.5">
        {DAYS.map((day, i) => {
          const focus = value[i] ?? 'rest'
          return (
            <button
              key={day}
              type="button"
              onClick={() => setEditing(i)}
              className="flex flex-col items-center gap-1.5"
              aria-label={`${DAYS_LONG[i]}: ${FOCUS[focus].label}`}
            >
              <span className="text-muted-foreground text-[11px] font-black tracking-wider uppercase">{day}</span>
              <motion.span
                key={focus}
                initial={{ scale: 0.7, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                className={cn(
                  'flex aspect-[3/5] w-full items-center justify-center rounded-xl text-[11px] leading-tight font-black uppercase shadow-sm [writing-mode:vertical-rl] sm:text-xs',
                  focus === 'rest' && 'border-foreground/25 text-muted-foreground border-2 border-dashed shadow-none',
                )}
                style={focus === 'rest' ? undefined : { backgroundColor: FOCUS[focus].color, color: FOCUS[focus].ink }}
              >
                <span className="rotate-180">{FOCUS[focus].short}</span>
              </motion.span>
            </button>
          )
        })}
      </div>
      <Sheet open={editing !== null} onOpenChange={(o) => (!o ? setEditing(null) : undefined)}>
        <SheetContent>
          <SheetTitle>{editing !== null ? DAYS_LONG[editing] : ''}</SheetTitle>
          <SheetDescription>What&apos;s the session?</SheetDescription>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {FOCUS_ORDER.map((f) => {
              const selected = editing !== null && value[editing] === f
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    if (editing === null) return
                    const next = [...value]
                    next[editing] = f
                    onChange(next)
                    setEditing(null)
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border-2 px-3 py-3 text-left text-sm font-bold transition',
                    selected ? 'border-primary' : 'border-border hover:border-foreground/30',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'size-3.5 shrink-0 rounded-full',
                      f === 'rest' && 'border-foreground/40 border-2 border-dashed',
                    )}
                    style={f === 'rest' ? undefined : { backgroundColor: FOCUS[f].color }}
                  />
                  {FOCUS[f].label}
                </button>
              )
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** Read-only split strip, used on profiles and cards. Highlights days that match `compareTo`. */
export function SplitStrip({
  split,
  compareTo,
  size = 'md',
}: {
  split: TrainingFocus[]
  compareTo?: TrainingFocus[]
  size?: 'sm' | 'md'
}) {
  if (split.length !== 7) return null
  return (
    <div className="grid grid-cols-7 gap-1">
      {DAYS.map((day, i) => {
        const focus = split[i]!
        const other = compareTo?.[i]
        const synced = other !== undefined && other === focus
        return (
          <div key={day} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                'text-muted-foreground font-black tracking-wider uppercase',
                size === 'sm' ? 'text-[9px]' : 'text-[10px]',
              )}
            >
              {day.slice(0, size === 'sm' ? 1 : 3)}
            </span>
            <span
              className={cn(
                'flex w-full items-center justify-center rounded-lg font-black uppercase',
                size === 'sm' ? 'h-6 text-[8px]' : 'h-9 text-[10px]',
                focus === 'rest' && 'border-foreground/25 text-muted-foreground border border-dashed',
                synced && 'ring-primary ring-offset-background ring-2 ring-offset-2',
              )}
              style={focus === 'rest' ? undefined : { backgroundColor: FOCUS[focus].color, color: FOCUS[focus].ink }}
              title={`${day}: ${FOCUS[focus].label}${synced ? ' (same as you)' : ''}`}
            >
              {size === 'sm' ? '' : FOCUS[focus].short}
            </span>
          </div>
        )
      })}
    </div>
  )
}
