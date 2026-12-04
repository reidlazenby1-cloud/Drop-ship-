'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Check, Lock, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { FieldError, FieldHint, Input, Label } from '@/components/ui/input'
import { Progress } from '@/components/ui/misc'
import { DobInput } from '@/components/auth/dob-input'
import { PhotoManager } from '@/components/profile/photo-manager'
import { PromptEditor, isPromptDraftComplete, type PromptDraft } from '@/components/profile/prompt-editor'
import { IntentionsEditor, isIntentionsComplete, type IntentionsDraft } from '@/components/profile/intentions-editor'
import { CityPicker } from '@/components/profile/city-picker'
import { IdentityEditor, isIdentityComplete, type IdentityDraft } from '@/components/profile/identity-editor'
import { InterestPicker } from '@/components/profile/interest-picker'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { formatDob, parseDob, type DobParts } from '@/lib/dates'
import { MIN_PHOTOS } from '@/lib/photos'
import type { Catalog } from '@/lib/data/catalog'
import type { MyPhoto } from '@/lib/data/me'
import { closeUnderageAction } from './actions'
import { brand } from '@/config/brand'
import { cn } from '@/lib/utils'

export type OnboardingInitial = {
  name: string
  birthdate: string | null
  identity: IdentityDraft
  city: { id: number; label: string } | null
  photos: MyPhoto[]
  prompts: (PromptDraft | null)[]
  interests: string[]
  heightCm: number | null
  jobTitle: string
  intentions: IntentionsDraft
}

type StepId = 'basics' | 'identity' | 'intentions' | 'location' | 'photos' | 'prompts' | 'interests' | 'pledge'

const STEPS: { id: StepId; title: string; sub: string }[] = [
  { id: 'basics', title: "Let's start with you", sub: 'First name and birthday. People see your age, never the date.' },
  { id: 'identity', title: "You, and who you're into", sub: 'We only show you people who want to see you too.' },
  {
    id: 'intentions',
    title: 'Get on the same page',
    sub: "Be upfront about what you want. Everyone's answer is on their profile, so nobody wastes a first date.",
  },
  { id: 'location', title: 'Where are you?', sub: 'City only. Never your exact location.' },
  { id: 'photos', title: 'Show your face', sub: '3 to 6 photos. Make the first one clearly you.' },
  { id: 'prompts', title: 'Give them an opener', sub: 'Three prompts. Specific beats clever every time.' },
  { id: 'interests', title: "What you're into", sub: 'Pick 3 to 10. What you share shows up in your match score.' },
  { id: 'pledge', title: `The ${brand.name} pledge`, sub: 'Last step. This one matters most.' },
]

const NAME_RE = /^\p{L}[\p{L} .'-]*$/u

function dobPartsFrom(iso: string | null): DobParts {
  if (!iso) return { month: '', day: '', year: '' }
  const [y, m, d] = iso.split('-')
  return { month: m ?? '', day: d ?? '', year: y ?? '' }
}

function firstIncomplete(initial: OnboardingInitial): number {
  const checks: Record<StepId, boolean> = {
    basics: Boolean(initial.name && initial.birthdate),
    identity: isIdentityComplete(initial.identity),
    intentions: isIntentionsComplete(initial.intentions),
    location: Boolean(initial.city),
    photos: initial.photos.length >= MIN_PHOTOS,
    prompts: isPromptDraftComplete(initial.prompts),
    interests: initial.interests.length >= 3,
    pledge: false,
  }
  const index = STEPS.findIndex((s) => !checks[s.id])
  return index === -1 ? STEPS.length - 1 : index
}

export function OnboardingFlow({ initial, catalog }: { initial: OnboardingInitial; catalog: Catalog }) {
  const router = useRouter()
  const [step, setStep] = useState(() => firstIncomplete(initial))
  const [direction, setDirection] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(initial.name)
  const [dob, setDob] = useState<DobParts>(dobPartsFrom(initial.birthdate))
  const dobLocked = Boolean(initial.birthdate)
  const [identity, setIdentity] = useState<IdentityDraft>(initial.identity)
  const [city, setCity] = useState(initial.city)
  const [photoCount, setPhotoCount] = useState(initial.photos.length)
  const [prompts, setPrompts] = useState<(PromptDraft | null)[]>(initial.prompts)
  const [interests, setInterests] = useState<string[]>(initial.interests)
  const [heightCm, setHeightCm] = useState<number | null>(initial.heightCm)
  const [jobTitle, setJobTitle] = useState(initial.jobTitle)
  const [intentions, setIntentions] = useState<IntentionsDraft>(initial.intentions)

  const current = STEPS[step]!
  const progress = ((step + 1) / STEPS.length) * 100

  const canContinue = useMemo(() => {
    switch (current.id) {
      case 'basics':
        return NAME_RE.test(name.trim()) && name.trim().length <= 30 && !('error' in parseDob(dob))
      case 'identity':
        return isIdentityComplete(identity)
      case 'intentions':
        return isIntentionsComplete(intentions)
      case 'location':
        return Boolean(city)
      case 'photos':
        return photoCount >= MIN_PHOTOS
      case 'prompts':
        return isPromptDraftComplete(prompts)
      case 'interests':
        return interests.length >= 3 && interests.length <= 10
      case 'pledge':
        return true
    }
  }, [current.id, name, dob, identity, intentions, city, photoCount, prompts, interests])

  const go = (next: number) => {
    setDirection(next > step ? 1 : -1)
    setError(null)
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save(): Promise<boolean> {
    const supabase = getSupabaseBrowser()
    switch (current.id) {
      case 'basics': {
        const parsed = parseDob(dob)
        if ('error' in parsed) {
          setError(parsed.error)
          return false
        }
        const { data, error: rpcError } = await supabase.rpc('save_basics', {
          p_display_name: name.trim(),
          p_birthdate: parsed.iso,
        })
        if (rpcError) throw rpcError
        if (data === 'underage') {
          await closeUnderageAction()
          router.replace('/age-restricted')
          return false
        }
        return true
      }
      case 'identity': {
        const { error: rpcError } = await supabase.rpc('save_identity', {
          p_gender: identity.gender!,
          p_gender_identity: identity.genderIdentity.trim(),
          p_show_me: identity.showMe,
        })
        if (rpcError) throw rpcError
        return true
      }
      case 'intentions': {
        const { error: rpcError } = await supabase.rpc('set_intentions', {
          p_looking_for: intentions.looking_for!,
          p_kids: intentions.kids ?? undefined,
          p_drinking: intentions.drinking ?? undefined,
          p_smoking: intentions.smoking ?? undefined,
        })
        if (rpcError) throw rpcError
        return true
      }
      case 'location': {
        const { error: rpcError } = await supabase.rpc('set_location', { p_city_id: city!.id })
        if (rpcError) throw rpcError
        return true
      }
      case 'photos':
        return true
      case 'prompts': {
        const { error: rpcError } = await supabase.rpc('set_prompts', {
          p_answers: prompts.map((p) => ({ prompt_id: p!.prompt_id, answer: p!.answer.trim() })),
        })
        if (rpcError) throw rpcError
        return true
      }
      case 'interests': {
        const { error: rpcError } = await supabase.rpc('set_interests', {
          p_interests: interests,
          p_height_cm: heightCm ?? undefined,
          p_job_title: jobTitle.trim() || undefined,
        })
        if (rpcError) throw rpcError
        return true
      }
      case 'pledge': {
        const { error: rpcError } = await supabase.rpc('complete_onboarding')
        if (rpcError) throw rpcError
        router.replace('/discover?welcome=1')
        return false
      }
    }
  }

  async function next() {
    if (!canContinue || saving) return
    setSaving(true)
    setError(null)
    try {
      const ok = await save()
      if (ok) go(Math.min(step + 1, STEPS.length - 1))
    } catch (err) {
      const message = friendlyError(err)
      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col">
      <header className="bg-background/90 sticky top-0 z-20 px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-3 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className="text-muted-foreground hover:text-foreground -ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-bold"
            >
              <ArrowLeft className="size-4" /> Back
            </button>
          ) : (
            <Logo markClassName="size-7" className="[&>span]:text-xl" />
          )}
          <span className="text-muted-foreground text-xs font-bold tracking-widest uppercase">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>
        <Progress value={progress} className="mt-3" />
      </header>

      <main className="flex-1 px-5 pt-4 pb-36">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          >
            <h1 className="font-display text-[2.6rem] leading-[1.04] font-semibold text-balance">{current.title}</h1>
            <p className="text-muted-foreground mt-2 text-base">{current.sub}</p>
            <div className="mt-8">
              {current.id === 'basics' ? (
                <div className="flex flex-col gap-7">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="first-name">First name</Label>
                    <Input
                      id="first-name"
                      autoComplete="given-name"
                      maxLength={30}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your first name"
                      className="h-14 text-xl font-bold"
                    />
                    <FieldHint>This is how you&apos;ll appear. You can&apos;t use a full name or emojis.</FieldHint>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label>Birthday</Label>
                    {dobLocked && initial.birthdate ? (
                      <div className="bg-muted flex items-center gap-3 rounded-2xl p-4">
                        <Lock className="text-muted-foreground size-5" />
                        <div>
                          <p className="font-bold">{formatDob(initial.birthdate)}</p>
                          <p className="text-muted-foreground text-sm">
                            Locked in. Contact support if it&apos;s wrong.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <DobInput value={dob} onChange={setDob} />
                        <FieldHint>{brand.name} is 18+. Your birthday can&apos;t be changed later.</FieldHint>
                      </>
                    )}
                  </div>
                </div>
              ) : null}

              {current.id === 'identity' ? <IdentityEditor value={identity} onChange={setIdentity} /> : null}

              {current.id === 'intentions' ? <IntentionsEditor value={intentions} onChange={setIntentions} /> : null}

              {current.id === 'location' ? <CityPicker value={city} onChange={setCity} /> : null}

              {current.id === 'photos' ? (
                <div className="flex flex-col gap-5">
                  <PhotoManager initial={initial.photos} minRequired={0} onChange={(p) => setPhotoCount(p.length)} />
                  <ul className="bg-muted grid gap-2 rounded-2xl p-4 text-sm">
                    <li className="flex gap-2">
                      <Check className="text-success mt-0.5 size-4 shrink-0" /> Clear face shot first, then show your
                      life
                    </li>
                    <li className="flex gap-2">
                      <Check className="text-success mt-0.5 size-4 shrink-0" /> Show what you love doing. Group shots
                      are fine after the first
                    </li>
                    <li className="flex gap-2">
                      <ShieldCheck className="text-link mt-0.5 size-4 shrink-0" /> Every photo is reviewed. No nudity,
                      no kids, no one else&apos;s face as your cover
                    </li>
                  </ul>
                </div>
              ) : null}

              {current.id === 'prompts' ? (
                <PromptEditor prompts={catalog.prompts} value={prompts} onChange={setPrompts} />
              ) : null}

              {current.id === 'interests' ? (
                <div className="flex flex-col gap-8">
                  <InterestPicker interests={catalog.interests} value={interests} onChange={setInterests} />
                  <div className="border-border grid gap-4 rounded-2xl border p-4">
                    <p className="text-sm font-bold">
                      The basics <span className="text-muted-foreground font-normal">(optional)</span>
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <Label htmlFor="height">Height</Label>
                        <select
                          id="height"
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
                      <div className="flex flex-col gap-2">
                        <Label htmlFor="job">Job</Label>
                        <Input
                          id="job"
                          maxLength={60}
                          value={jobTitle}
                          onChange={(e) => setJobTitle(e.target.value)}
                          placeholder="e.g. Nurse"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {current.id === 'pledge' ? <Pledge /> : null}
            </div>
            <div className="mt-6">
              <FieldError>{error}</FieldError>
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-border bg-background/95 fixed inset-x-0 bottom-0 z-20 border-t backdrop-blur-xl">
        <div className="safe-bottom mx-auto w-full max-w-lg px-5 pt-3">
          <Button
            size="xl"
            className={cn('w-full', current.id === 'pledge' && 'animate-pulse-glow')}
            disabled={!canContinue}
            loading={saving}
            onClick={next}
          >
            {current.id === 'pledge'
              ? "I'm in"
              : current.id === 'photos' && photoCount < MIN_PHOTOS
                ? `Add ${MIN_PHOTOS - photoCount} more`
                : 'Continue'}
          </Button>
        </div>
      </footer>
    </div>
  )
}

const HEIGHTS = Array.from({ length: 41 }, (_, i) => {
  const inches = 56 + i // 4'8" to 8'0"... trimmed by range below
  const cm = Math.round(inches * 2.54)
  return { cm, label: `${Math.floor(inches / 12)}'${inches % 12}" · ${cm} cm` }
}).filter((h) => h.cm >= 140 && h.cm <= 215)

function Pledge() {
  const items = [
    ['Be real.', 'Real photos, real age, real first name. Fake profiles are removed for good.'],
    ['Respect a no.', 'Unmatched means done. No workarounds, no second accounts.'],
    ['Keep it clean.', 'No unsolicited nudes, no harassment, no hate. Ever.'],
    ['Meet smart.', 'Public place, your own ride, a friend in the loop.'],
    ['Report creeps.', "It's anonymous, it's reviewed by humans, and it protects everyone."],
  ] as const
  return (
    <ol className="flex flex-col gap-3">
      {items.map(([title, body], i) => (
        <motion.li
          key={title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 * i, type: 'spring', stiffness: 300, damping: 26 }}
          className="border-border bg-card flex gap-4 rounded-2xl border p-4"
        >
          <span className="font-display text-link text-3xl leading-none font-semibold">{i + 1}</span>
          <div>
            <p className="text-base font-extrabold">{title}</p>
            <p className="text-muted-foreground text-sm">{body}</p>
          </div>
        </motion.li>
      ))}
    </ol>
  )
}
