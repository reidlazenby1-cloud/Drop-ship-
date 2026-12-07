'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { updateConfigAction } from '@/app/admin/actions'
import type { Database } from '@/lib/supabase/database.types'
import { brand } from '@/config/brand'

type Config = Database['public']['Tables']['app_config']['Row']

export function ConfigForm({ initial }: { initial: Config }) {
  const [config, setConfig] = useState(initial)
  const [pending, start] = useTransition()
  const save = (patch: Partial<Config>) => {
    const previous = config
    setConfig({ ...config, ...patch })
    start(async () => {
      const result = await updateConfigAction(patch)
      if (!result.ok) {
        setConfig(previous)
        toast.error(result.error)
      } else toast.success('Saved.')
    })
  }

  return (
    <div className="mt-6 grid gap-4">
      <Toggle
        title="Auto-approve photos"
        hint="Off (recommended at launch): every new photo waits in the review queue. On: photos go live instantly and skip review."
        checked={config.auto_approve_photos}
        disabled={pending}
        onChange={(v) => save({ auto_approve_photos: v })}
      />
      <Toggle
        title="Show demo profiles"
        hint="Local development only. Must be OFF in production (npm run purge:demo also turns it off)."
        checked={config.show_demo_profiles}
        disabled={pending}
        onChange={(v) => {
          if (v && !window.confirm('Show demo profiles to real members? Only do this on a dev or staging project.'))
            return
          save({ show_demo_profiles: v })
        }}
      />
      <NumberSetting
        label="Free likes per 24 hours"
        value={config.free_daily_likes}
        min={1}
        max={500}
        onSave={(v) => save({ free_daily_likes: v })}
        disabled={pending}
      />
      <NumberSetting
        label="Free stars per week"
        value={config.free_weekly_stars}
        min={0}
        max={50}
        onSave={(v) => save({ free_weekly_stars: v })}
        disabled={pending}
      />
      <NumberSetting
        label={`${brand.premiumName} stars per week`}
        value={config.plus_weekly_stars}
        min={0}
        max={100}
        onSave={(v) => save({ plus_weekly_stars: v })}
        disabled={pending}
      />
      <NumberSetting
        label={`${brand.selectName} stars per week`}
        value={config.select_weekly_stars}
        min={0}
        max={100}
        onSave={(v) => save({ select_weekly_stars: v })}
        disabled={pending}
      />
      <NumberSetting
        label="Signup circuit breaker (per minute, app-wide)"
        value={config.max_signups_per_minute}
        min={1}
        max={100000}
        onSave={(v) => save({ max_signups_per_minute: v })}
        disabled={pending}
      />
    </div>
  )
}

function Toggle({
  title,
  hint,
  checked,
  disabled,
  onChange,
}: {
  title: string
  hint: string
  checked: boolean
  disabled: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="border-border bg-card flex items-start justify-between gap-4 rounded-3xl border p-4">
      <span>
        <span className="block font-bold">{title}</span>
        <span className="text-muted-foreground text-sm">{hint}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={title} />
    </label>
  )
}

function NumberSetting({
  label,
  value,
  min,
  max,
  disabled,
  onSave,
}: {
  label: string
  value: number
  min: number
  max: number
  disabled: boolean
  onSave: (v: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  const n = Number(draft)
  const valid = Number.isInteger(n) && n >= min && n <= max
  return (
    <div className="border-border bg-card flex items-end gap-3 rounded-3xl border p-4">
      <div className="grid flex-1 gap-2">
        <Label htmlFor={label}>{label}</Label>
        <Input
          id={label}
          inputMode="numeric"
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
          aria-invalid={!valid || undefined}
        />
      </div>
      <Button disabled={disabled || !valid || n === value} onClick={() => onSave(n)}>
        Save
      </Button>
    </div>
  )
}
