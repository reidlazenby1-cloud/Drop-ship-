'use client'

import { useState } from 'react'
import { Crown, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { Chip } from '@/components/ui/misc'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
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
import { brand } from '@/config/brand'
import type { InterestOption } from '@/lib/data/catalog'
import { cn } from '@/lib/utils'

export type DiscoveryPrefs = {
  pref_age_min: number
  pref_age_max: number
  pref_distance_km: number
  pref_goals: RelationshipGoal[]
  pref_interests: string[]
  pref_kids: KidsPlan[]
  pref_drinking: Habit[]
  pref_smoking: Habit[]
  pref_min_match: number
  pref_verified_only: boolean
}

const KM_PER_MI = 1.609344

export function FiltersSheet({
  open,
  onOpenChange,
  userId,
  prefs,
  premium,
  unit,
  interests,
  onSaved,
  onUpsell,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  prefs: DiscoveryPrefs
  premium: boolean
  unit: 'mi' | 'km'
  interests: InterestOption[]
  onSaved: (prefs: DiscoveryPrefs) => void
  onUpsell: () => void
}) {
  const [draft, setDraft] = useState<DiscoveryPrefs>(prefs)
  const [saving, setSaving] = useState(false)
  const distanceDisplay = unit === 'mi' ? Math.round(draft.pref_distance_km / KM_PER_MI) : draft.pref_distance_km
  const maxDisplay = unit === 'mi' ? 300 : 500

  const toggle = <T,>(list: T[], value: T) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value]

  const save = async () => {
    setSaving(true)
    const { error } = await getSupabaseBrowser().from('profiles').update(draft).eq('id', userId)
    setSaving(false)
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    onSaved(draft)
    onOpenChange(false)
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (o) setDraft(prefs)
        onOpenChange(o)
      }}
    >
      <SheetContent>
        <SheetTitle>Filters</SheetTitle>
        <SheetDescription>Choose who shows up in your deck.</SheetDescription>

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-extrabold">Age</h3>
            <span className="font-display text-2xl font-semibold tabular-nums">
              {draft.pref_age_min}–{draft.pref_age_max}
              {draft.pref_age_max >= 80 ? '+' : ''}
            </span>
          </div>
          <Slider
            min={18}
            max={80}
            step={1}
            minStepsBetweenThumbs={1}
            value={[draft.pref_age_min, Math.min(draft.pref_age_max, 80)]}
            onValueChange={([min, max]) =>
              setDraft({ ...draft, pref_age_min: min!, pref_age_max: max! >= 80 ? 99 : max! })
            }
            aria-label="Age range"
          />
        </section>

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-extrabold">Distance</h3>
            <span className="font-display text-2xl font-semibold tabular-nums">
              {distanceDisplay} {unit}
            </span>
          </div>
          <Slider
            min={5}
            max={maxDisplay}
            step={5}
            value={[distanceDisplay]}
            onValueChange={([v]) =>
              setDraft({
                ...draft,
                pref_distance_km: Math.min(500, Math.max(5, Math.round(unit === 'mi' ? v! * KM_PER_MI : v!))),
              })
            }
            aria-label="Maximum distance"
          />
        </section>

        <section className="border-border mt-6 flex items-center justify-between gap-4 rounded-2xl border p-4">
          <label htmlFor="verified-only" className="min-w-0">
            <span className="flex items-center gap-1.5 font-extrabold">
              Verified only <VerifiedBadge />
            </span>
            <span className="text-muted-foreground block text-sm">Only people who passed a selfie check.</span>
          </label>
          <Switch
            id="verified-only"
            checked={draft.pref_verified_only}
            onCheckedChange={(v) => setDraft({ ...draft, pref_verified_only: v })}
          />
        </section>

        <section className="mt-6">
          <h3 className="font-extrabold">Looking for</h3>
          <p className="text-muted-foreground mb-3 text-sm">Leave empty to see everyone.</p>
          <div className="flex flex-wrap gap-2">
            {GOAL_ORDER.map((g) => (
              <Chip
                key={g}
                selected={draft.pref_goals.includes(g)}
                onClick={() => setDraft({ ...draft, pref_goals: toggle(draft.pref_goals, g) })}
              >
                {GOALS[g].emoji} {GOALS[g].short}
              </Chip>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h3 className="font-extrabold">Into</h3>
          <p className="text-muted-foreground mb-3 text-sm">Only show people who share at least one of these.</p>
          <div className="flex flex-wrap gap-2">
            {interests.map((i) => (
              <Chip
                key={i.id}
                selected={draft.pref_interests.includes(i.id)}
                disabled={!draft.pref_interests.includes(i.id) && draft.pref_interests.length >= 10}
                onClick={() => setDraft({ ...draft, pref_interests: toggle(draft.pref_interests, i.id) })}
              >
                {i.emoji} {i.label}
              </Chip>
            ))}
          </div>
        </section>

        <section
          className={cn('relative mt-8 rounded-3xl border-2 p-4', premium ? 'border-primary/40' : 'border-border')}
        >
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-extrabold">
              <Crown className="text-link size-4" /> {brand.premiumName} filters
            </h3>
            {!premium ? (
              <button
                type="button"
                onClick={onUpsell}
                className="text-link inline-flex items-center gap-1 text-xs font-extrabold uppercase"
              >
                <Lock className="size-3.5" /> Unlock
              </button>
            ) : null}
          </div>
          <fieldset disabled={!premium} className={cn('mt-4 grid gap-5', !premium && 'pointer-events-none opacity-50')}>
            <ChipGroup
              title="Kids"
              options={KIDS_ORDER.map((k) => ({ value: k, label: KIDS[k].label }))}
              value={draft.pref_kids}
              onToggle={(k) => setDraft({ ...draft, pref_kids: toggle(draft.pref_kids, k) })}
            />
            <ChipGroup
              title="Drinking"
              options={HABIT_ORDER.map((h) => ({ value: h, label: DRINKING[h].label }))}
              value={draft.pref_drinking}
              onToggle={(h) => setDraft({ ...draft, pref_drinking: toggle(draft.pref_drinking, h) })}
            />
            <ChipGroup
              title="Smoking"
              options={HABIT_ORDER.map((h) => ({ value: h, label: SMOKING[h].label }))}
              value={draft.pref_smoking}
              onToggle={(h) => setDraft({ ...draft, pref_smoking: toggle(draft.pref_smoking, h) })}
            />
            <div>
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-bold">Minimum match</p>
                <span className="font-display text-xl font-semibold tabular-nums">
                  {draft.pref_min_match ? `${draft.pref_min_match}%` : 'Any'}
                </span>
              </div>
              <Slider
                min={0}
                max={90}
                step={5}
                value={[draft.pref_min_match]}
                onValueChange={([v]) => setDraft({ ...draft, pref_min_match: v! })}
                aria-label="Minimum match score"
              />
              <p className="text-muted-foreground mt-2 text-xs">
                Hides people below this {brand.signatureFeature} score. People who skipped a question still show up.
              </p>
            </div>
          </fieldset>
        </section>

        <Button size="lg" className="mt-6 w-full" loading={saving} onClick={save}>
          Show me
        </Button>
      </SheetContent>
    </Sheet>
  )
}

function ChipGroup<T extends string>({
  title,
  options,
  value,
  onToggle,
}: {
  title: string
  options: { value: T; label: string }[]
  value: T[]
  onToggle: (value: T) => void
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-bold">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip key={option.value} selected={value.includes(option.value)} onClick={() => onToggle(option.value)}>
            {option.label}
          </Chip>
        ))}
      </div>
    </div>
  )
}
