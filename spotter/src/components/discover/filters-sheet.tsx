'use client'

import { useState } from 'react'
import { Crown, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Chip } from '@/components/ui/misc'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { LEVELS, LEVEL_ORDER, WINDOWS, WINDOW_ORDER, type TrainingLevel, type TrainingWindow } from '@/lib/training'
import type { InterestOption, StyleOption } from '@/lib/data/catalog'
import { cn } from '@/lib/utils'

export type DiscoveryPrefs = {
  pref_age_min: number
  pref_age_max: number
  pref_distance_km: number
  pref_interests: string[]
  pref_windows: TrainingWindow[]
  pref_styles: string[]
  pref_levels: TrainingLevel[]
  pref_min_sync: number
  pref_shared_rest: boolean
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
  styles,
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
  styles: StyleOption[]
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
        <SheetDescription>Dial in who shows up in your deck.</SheetDescription>

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-extrabold">Age</h3>
            <span className="font-display text-2xl font-black tabular-nums">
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
            <span className="font-display text-2xl font-black tabular-nums">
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
              <Crown className="text-link size-4" /> Advanced Split Sync
            </h3>
            {!premium ? (
              <button
                type="button"
                onClick={onUpsell}
                className="text-link inline-flex items-center gap-1 text-xs font-black uppercase"
              >
                <Lock className="size-3.5" /> Unlock
              </button>
            ) : null}
          </div>
          <fieldset disabled={!premium} className={cn('mt-4 grid gap-5', !premium && 'pointer-events-none opacity-50')}>
            <div>
              <p className="mb-2 text-sm font-bold">Trains</p>
              <div className="flex flex-wrap gap-2">
                {WINDOW_ORDER.map((w) => (
                  <Chip
                    key={w}
                    selected={draft.pref_windows.includes(w)}
                    onClick={() => setDraft({ ...draft, pref_windows: toggle(draft.pref_windows, w) })}
                  >
                    {WINDOWS[w].label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-bold">Style</p>
              <div className="flex flex-wrap gap-2">
                {styles.map((s) => (
                  <Chip
                    key={s.id}
                    selected={draft.pref_styles.includes(s.id)}
                    onClick={() => setDraft({ ...draft, pref_styles: toggle(draft.pref_styles, s.id) })}
                  >
                    {s.emoji} {s.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-bold">Experience</p>
              <div className="flex flex-wrap gap-2">
                {LEVEL_ORDER.map((l) => (
                  <Chip
                    key={l}
                    selected={draft.pref_levels.includes(l)}
                    onClick={() => setDraft({ ...draft, pref_levels: toggle(draft.pref_levels, l) })}
                  >
                    {LEVELS[l].label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-bold">Minimum Split Sync</p>
                <span className="font-display text-xl font-black tabular-nums">{draft.pref_min_sync || 'Any'}</span>
              </div>
              <Slider
                min={0}
                max={90}
                step={5}
                value={[draft.pref_min_sync]}
                onValueChange={([v]) => setDraft({ ...draft, pref_min_sync: v! })}
                aria-label="Minimum Split Sync"
              />
            </div>
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-bold">Shares a rest day with me</span>
                <span className="text-muted-foreground text-xs">Guaranteed date-night overlap</span>
              </span>
              <Switch
                checked={draft.pref_shared_rest}
                onCheckedChange={(v) => setDraft({ ...draft, pref_shared_rest: v })}
              />
            </label>
          </fieldset>
        </section>

        <Button size="lg" className="mt-6 w-full" loading={saving} onClick={save}>
          Show me
        </Button>
      </SheetContent>
    </Sheet>
  )
}
