'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FieldHint, Input, Label } from '@/components/ui/input'
import { PhotoManager } from '@/components/profile/photo-manager'
import { PromptEditor, isPromptDraftComplete, type PromptDraft } from '@/components/profile/prompt-editor'
import { IntentionsEditor, isIntentionsComplete, type IntentionsDraft } from '@/components/profile/intentions-editor'
import { CityPicker } from '@/components/profile/city-picker'
import { IdentityEditor, isIdentityComplete, type IdentityDraft } from '@/components/profile/identity-editor'
import { InterestPicker } from '@/components/profile/interest-picker'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import type { Catalog } from '@/lib/data/catalog'
import type { MyPhoto } from '@/lib/data/me'
import { cn } from '@/lib/utils'

export type EditInitial = {
  userId: string
  name: string
  heightCm: number | null
  jobTitle: string
  identity: IdentityDraft
  city: { id: number; label: string } | null
  photos: MyPhoto[]
  prompts: (PromptDraft | null)[]
  interests: string[]
  intentions: IntentionsDraft
  unit: 'mi' | 'km'
}

const NAME_RE = /^\p{L}[\p{L} .'-]*$/u
const HEIGHTS = Array.from({ length: 76 }, (_, i) => 140 + i).map((cm) => {
  const inches = Math.round(cm / 2.54)
  return { cm, label: `${Math.floor(inches / 12)}'${inches % 12}" · ${cm} cm` }
})

export function EditProfile({ initial, catalog }: { initial: EditInitial; catalog: Catalog }) {
  const supabase = getSupabaseBrowser()

  const [name, setName] = useState(initial.name)
  const [heightCm, setHeightCm] = useState(initial.heightCm)
  const [jobTitle, setJobTitle] = useState(initial.jobTitle)
  const [identity, setIdentity] = useState(initial.identity)
  const [city, setCity] = useState(initial.city)
  const [prompts, setPrompts] = useState(initial.prompts)
  const [interests, setInterests] = useState(initial.interests)
  const [intentions, setIntentions] = useState(initial.intentions)
  const [saved, setSaved] = useState({
    about: JSON.stringify([initial.name, initial.heightCm, initial.jobTitle]),
    identity: JSON.stringify(initial.identity),
    city: initial.city?.id ?? null,
    prompts: JSON.stringify(initial.prompts),
    interests: JSON.stringify([...initial.interests].sort()),
    intentions: JSON.stringify(initial.intentions),
  })

  const run = async (
    key: keyof typeof saved,
    task: () => Promise<{ error: unknown }>,
    snapshot: string | number | null,
  ) => {
    const { error } = await task()
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    setSaved((s) => ({ ...s, [key]: snapshot }))
    toast.success('Saved. Looking strong.')
  }

  const aboutSnapshot = JSON.stringify([name, heightCm, jobTitle])
  const nameValid = NAME_RE.test(name.trim()) && name.trim().length <= 30

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-16 lg:px-8 lg:pt-6">
      <header className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Back to profile"
          className="hover:bg-foreground/8 inline-flex size-10 items-center justify-center rounded-full"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="font-display text-4xl leading-none font-semibold">Edit profile</h1>
      </header>

      <div className="mt-6 flex flex-col gap-5">
        <Section title="Photos" hint="3 to 6. Changes save instantly. New photos are reviewed before others see them.">
          <PhotoManager initial={initial.photos} minRequired={3} />
        </Section>

        <Section
          title="Prompts"
          action={
            <SaveButton
              dirty={JSON.stringify(prompts) !== saved.prompts}
              disabled={!isPromptDraftComplete(prompts)}
              onSave={() =>
                run(
                  'prompts',
                  async () =>
                    supabase.rpc('set_prompts', {
                      p_answers: prompts.map((p) => ({ prompt_id: p!.prompt_id, answer: p!.answer.trim() })),
                    }),
                  JSON.stringify(prompts),
                )
              }
            />
          }
        >
          <PromptEditor prompts={catalog.prompts} value={prompts} onChange={setPrompts} />
        </Section>

        <Section
          title="Same Page"
          hint="What you're looking for, kids, drinking and smoking. This drives your matches."
          action={
            <SaveButton
              dirty={JSON.stringify(intentions) !== saved.intentions}
              disabled={!isIntentionsComplete(intentions)}
              onSave={() =>
                run(
                  'intentions',
                  async () =>
                    supabase.rpc('set_intentions', {
                      p_looking_for: intentions.looking_for!,
                      p_kids: intentions.kids ?? undefined,
                      p_drinking: intentions.drinking ?? undefined,
                      p_smoking: intentions.smoking ?? undefined,
                    }),
                  JSON.stringify(intentions),
                )
              }
            />
          }
        >
          <IntentionsEditor value={intentions} onChange={setIntentions} />
        </Section>

        <Section
          title="About"
          action={
            <SaveButton
              dirty={aboutSnapshot !== saved.about}
              disabled={!nameValid}
              onSave={() =>
                run(
                  'about',
                  async () =>
                    supabase
                      .from('profiles')
                      .update({ display_name: name.trim(), height_cm: heightCm, job_title: jobTitle.trim() || null })
                      .eq('id', initial.userId),
                  aboutSnapshot,
                )
              }
            />
          }
        >
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">First name</Label>
              <Input
                id="edit-name"
                maxLength={30}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!nameValid || undefined}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="edit-height">Height</Label>
                <select
                  id="edit-height"
                  value={heightCm ?? ''}
                  onChange={(e) => setHeightCm(e.target.value ? Number(e.target.value) : null)}
                  className="border-input bg-card focus-visible:border-ring h-12 rounded-2xl border-2 px-3 text-base focus-visible:outline-none"
                >
                  <option value="">Prefer not to say</option>
                  {HEIGHTS.map((h) => (
                    <option key={h.cm} value={h.cm}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-job">Job</Label>
                <Input id="edit-job" maxLength={60} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
              </div>
            </div>
            <FieldHint>Your birthday is locked. Contact support if it&apos;s wrong.</FieldHint>
          </div>
        </Section>

        <Section
          title="Interests"
          action={
            <SaveButton
              dirty={JSON.stringify([...interests].sort()) !== saved.interests}
              disabled={interests.length < 3}
              onSave={() =>
                run(
                  'interests',
                  async () =>
                    supabase.rpc('set_interests', {
                      p_interests: interests,
                      p_height_cm: heightCm ?? undefined,
                      p_job_title: jobTitle.trim() || undefined,
                    }),
                  JSON.stringify([...interests].sort()),
                )
              }
            />
          }
        >
          <InterestPicker interests={catalog.interests} value={interests} onChange={setInterests} />
        </Section>

        <Section
          title="Identity"
          action={
            <SaveButton
              dirty={JSON.stringify(identity) !== saved.identity}
              disabled={!isIdentityComplete(identity)}
              onSave={() =>
                run(
                  'identity',
                  async () =>
                    supabase.rpc('save_identity', {
                      p_gender: identity.gender!,
                      p_gender_identity: identity.genderIdentity.trim(),
                      p_show_me: identity.showMe,
                    }),
                  JSON.stringify(identity),
                )
              }
            />
          }
        >
          <IdentityEditor value={identity} onChange={setIdentity} />
        </Section>

        <Section
          title="Location"
          action={
            <SaveButton
              dirty={(city?.id ?? null) !== saved.city}
              disabled={!city}
              onSave={() =>
                run('city', async () => supabase.rpc('set_location', { p_city_id: city!.id }), city?.id ?? null)
              }
            />
          }
        >
          <CityPicker value={city} onChange={setCity} />
        </Section>
      </div>
    </div>
  )
}

function Section({
  title,
  hint,
  action,
  children,
}: {
  title: string
  hint?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="border-border bg-card rounded-3xl border p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl leading-none font-semibold">{title}</h2>
          {hint ? <p className="text-muted-foreground mt-1 text-sm">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function SaveButton({ dirty, disabled, onSave }: { dirty: boolean; disabled?: boolean; onSave: () => Promise<void> }) {
  const [saving, setSaving] = useState(false)
  return (
    <Button
      size="sm"
      variant={dirty ? 'primary' : 'muted'}
      disabled={!dirty || disabled}
      loading={saving}
      className={cn(!dirty && 'text-muted-foreground')}
      onClick={async () => {
        setSaving(true)
        try {
          await onSave()
        } finally {
          setSaving(false)
        }
      }}
    >
      {!dirty && !saving ? <Check /> : null}
      {dirty ? 'Save' : 'Saved'}
    </Button>
  )
}
