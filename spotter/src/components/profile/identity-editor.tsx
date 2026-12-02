'use client'

import { Check } from 'lucide-react'
import { Input, Label } from '@/components/ui/input'
import { GENDERS, type Gender } from '@/lib/training'
import { cn } from '@/lib/utils'

export type IdentityDraft = { gender: Gender | null; genderIdentity: string; showMe: Gender[] }

export function isIdentityComplete(d: IdentityDraft) {
  return Boolean(d.gender) && d.showMe.length > 0
}

export function IdentityEditor({ value, onChange }: { value: IdentityDraft; onChange: (v: IdentityDraft) => void }) {
  const everyone = value.showMe.length === GENDERS.length
  return (
    <div className="flex flex-col gap-8">
      <section>
        <h3 className="mb-3 text-lg font-extrabold">I am a…</h3>
        <div className="grid grid-cols-3 gap-2">
          {GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              aria-pressed={value.gender === g.value}
              onClick={() => onChange({ ...value, gender: g.value })}
              className={cn(
                'h-14 rounded-2xl border-2 text-base font-extrabold transition active:scale-[0.97]',
                value.gender === g.value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-foreground/30',
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Label htmlFor="gender-identity">
            More specific? <span className="text-muted-foreground font-normal">(optional, shown on your profile)</span>
          </Label>
          <Input
            id="gender-identity"
            maxLength={40}
            placeholder="e.g. trans woman, genderfluid"
            value={value.genderIdentity}
            onChange={(e) => onChange({ ...value, genderIdentity: e.target.value })}
          />
        </div>
      </section>
      <section>
        <h3 className="mb-3 text-lg font-extrabold">Show me</h3>
        <div className="flex flex-col gap-2">
          {GENDERS.map((g) => {
            const selected = value.showMe.includes(g.value)
            return (
              <button
                key={g.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onChange({
                    ...value,
                    showMe: selected ? value.showMe.filter((x) => x !== g.value) : [...value.showMe, g.value],
                  })
                }
                className={cn(
                  'flex h-14 items-center justify-between rounded-2xl border-2 px-5 text-base font-bold transition',
                  selected ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-foreground/30',
                )}
              >
                {g.plural}
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full border-2',
                    selected ? 'border-primary bg-primary text-primary-foreground' : 'border-foreground/25',
                  )}
                >
                  {selected ? <Check className="size-4" strokeWidth={3} /> : null}
                </span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => onChange({ ...value, showMe: everyone ? [] : GENDERS.map((g) => g.value) })}
            className="text-link mt-1 self-start text-sm font-bold hover:underline"
          >
            {everyone ? 'Clear' : 'Everyone'}
          </button>
        </div>
        <p className="text-muted-foreground mt-3 text-sm">
          Preferences are mutual: you only see people who&apos;d also want to see you.
        </p>
      </section>
    </div>
  )
}
