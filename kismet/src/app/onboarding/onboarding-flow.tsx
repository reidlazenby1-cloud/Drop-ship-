'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { ArrowLeft, Check, CloudOff, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { FieldError, FieldHint, Input, Label } from '@/components/ui/input'
import { DobInput } from '@/components/auth/dob-input'
import type { PromptDraft } from '@/components/profile/prompt-editor'
import type { IntentionsDraft } from '@/components/profile/intentions-editor'
import type { IdentityDraft } from '@/components/profile/identity-editor'
import { CityPicker } from '@/components/profile/city-picker'
import { InterestPicker } from '@/components/profile/interest-picker'
import { ChapterProgress } from '@/components/onboarding/chapter-progress'
import { CheckCards, RadioCards } from '@/components/onboarding/choice-cards'
import { PhotoStep } from '@/components/onboarding/photo-step'
import { PromptComposer } from '@/components/onboarding/prompt-composer'
import { QuizInsight, SignalMeter } from '@/components/onboarding/same-page-insight'
import { applyDraft, draftStep, newerDraft, parseDraft, type DraftValues } from '@/components/onboarding/draft'
import { readSessionDraft, useProgressSync, type SyncStatus } from '@/components/onboarding/use-progress-sync'
import {
  INTERESTS_MAX,
  INTERESTS_MIN,
  JOB_MAX,
  NAME_MAX,
  STEPS,
  firstBlockingIndex,
  isStepId,
  isStepValid,
  maxReachableIndex,
  resolveResume,
  stepIndex,
  type AnswerShares,
  type FlowValues,
  type StepId,
} from '@/components/onboarding/flow-steps'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { errorCode, friendlyError } from '@/lib/errors'
import { formatDob, parseDob, type DobParts } from '@/lib/dates'
import { DRINKING, GENDERS, GOALS, GOAL_ORDER, HABIT_ORDER, KIDS, KIDS_ORDER, SMOKING } from '@/lib/compat'
import { MIN_PHOTOS } from '@/lib/photos'
import type { Catalog } from '@/lib/data/catalog'
import type { MyPhoto } from '@/lib/data/me'
import { closeUnderageAction } from './actions'
import { brand } from '@/config/brand'
import { cn } from '@/lib/utils'
import { haptic, springs, stagger } from '@/lib/motion'

export type OnboardingInitial = {
  userId: string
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
  /** Saved progress (public.onboarding_progress), if the member has been here before. */
  progress: { step: string; furthest: string; draft: unknown } | null
  /** The step in the address bar, so a refresh reopens the same screen. */
  urlStep: string | null
}

const COPY: Record<StepId, { title: string; sub: string }> = {
  basics: {
    title: "Let's start with you",
    sub: 'First name and birthday. People see your age, never the date.',
  },
  identity: { title: "You, and who you're into", sub: 'We only show you people who want to see you too.' },
  location: { title: 'Where are you?', sub: 'City only. Never your exact location.' },
  details: {
    title: 'A few basics',
    sub: 'Optional, and on your profile if you add them. Small details start conversations.',
  },
  goal: {
    title: 'What are you looking for?',
    sub: 'Be upfront. Everyone’s answer is on their profile, so nobody wastes a first date.',
  },
  kids: { title: 'Kids, someday?', sub: 'Optional, and you can change it any time.' },
  photos: { title: 'Show your face', sub: '3 to 6 photos. Four or more tells your story best.' },
  prompts: { title: 'Give them an opener', sub: 'Three prompts. Specific beats clever, and the coach will help.' },
  drinking: { title: 'Do you drink?', sub: 'Three quick questions. Each one sharpens who we show you.' },
  smoking: { title: 'Do you smoke?', sub: 'Two more. Honest answers make better matches.' },
  interests: {
    title: "What you're into",
    sub: `Pick ${INTERESTS_MIN} to ${INTERESTS_MAX}. What you share shows up in your score.`,
  },
  pledge: { title: `The ${brand.name} pledge`, sub: 'Last step. This one matters most.' },
}

/** Each group is saved by one database call; quiz answers all go through set_intentions. */
type CommitGroup = 'basics' | 'identity' | 'location' | 'details' | 'intentions' | 'prompts' | 'interests'
const GROUP_ORDER: CommitGroup[] = ['basics', 'identity', 'location', 'details', 'intentions', 'prompts', 'interests']
const GROUP_OF: Partial<Record<StepId, CommitGroup>> = {
  basics: 'basics',
  identity: 'identity',
  location: 'location',
  details: 'details',
  goal: 'intentions',
  kids: 'intentions',
  drinking: 'intentions',
  smoking: 'intentions',
  prompts: 'prompts',
  interests: 'interests',
}
const GROUP_STEP: Record<CommitGroup, StepId> = {
  basics: 'basics',
  identity: 'identity',
  location: 'location',
  details: 'details',
  intentions: 'goal',
  prompts: 'prompts',
  interests: 'interests',
}

const HEIGHTS = Array.from({ length: 41 }, (_, i) => {
  const inches = 56 + i
  const cm = Math.round(inches * 2.54)
  return { cm, label: `${Math.floor(inches / 12)}'${inches % 12}" · ${cm} cm` }
}).filter((h) => h.cm >= 140 && h.cm <= 215)

function dobPartsFrom(iso: string | null): DobParts {
  if (!iso) return { month: '', day: '', year: '' }
  const [y, m, d] = iso.split('-')
  return { month: m ?? '', day: d ?? '', year: y ?? '' }
}

/** What the database holds for a group, as a comparable string: a group is "dirty" when it differs. */
function snapshot(group: CommitGroup, v: DraftValues, dobLocked: boolean): string {
  switch (group) {
    case 'basics':
      return JSON.stringify([v.name.trim(), dobLocked ? null : v.dob])
    case 'identity':
      return JSON.stringify([v.identity.gender, v.identity.genderIdentity.trim(), [...v.identity.showMe].sort()])
    case 'location':
      return JSON.stringify(v.city?.id ?? null)
    case 'details':
      return JSON.stringify([v.heightCm, v.jobTitle.trim()])
    case 'intentions':
      return JSON.stringify([v.intentions.looking_for, v.intentions.kids, v.intentions.drinking, v.intentions.smoking])
    case 'prompts':
      return JSON.stringify(v.prompts.map((p) => (p ? [p.prompt_id, p.answer.replace(/\s+/g, ' ').trim()] : null)))
    case 'interests':
      return JSON.stringify([...v.interests].sort())
  }
}

function snapshots(v: DraftValues, dobLocked: boolean) {
  return Object.fromEntries(GROUP_ORDER.map((g) => [g, snapshot(g, v, dobLocked)])) as Record<CommitGroup, string>
}

export function OnboardingFlow({
  initial,
  catalog,
  shares,
}: {
  initial: OnboardingInitial
  catalog: Catalog
  shares: AnswerShares
}) {
  const router = useRouter()
  const dobLocked = Boolean(initial.birthdate)
  const catalogIds = useMemo(
    () => ({
      promptIds: new Set(catalog.prompts.map((p) => p.id)),
      interestIds: new Set(catalog.interests.map((i) => i.id)),
    }),
    [catalog],
  )
  const serverValues = useMemo<DraftValues>(
    () => ({
      name: initial.name,
      dob: dobPartsFrom(initial.birthdate),
      identity: initial.identity,
      city: initial.city,
      heightCm: initial.heightCm,
      jobTitle: initial.jobTitle,
      intentions: initial.intentions,
      prompts: initial.prompts,
      interests: initial.interests,
    }),
    [initial],
  )
  const serverDraft = useMemo(() => parseDraft(initial.progress?.draft), [initial])

  const [values, setValues] = useState<DraftValues>(() => applyDraft(serverValues, serverDraft, catalogIds))
  const [photos, setPhotos] = useState<MyPhoto[]>(initial.photos)
  const all = useMemo<FlowValues>(() => ({ ...values, photoCount: photos.length }), [values, photos.length])

  const [nav, setNav] = useState(() => {
    const resume = resolveResume({
      values: { ...applyDraft(serverValues, serverDraft, catalogIds), photoCount: initial.photos.length },
      dobLocked,
      urlStep: initial.urlStep,
      savedStep: initial.progress?.step ?? draftStep(serverDraft),
      savedFurthest: initial.progress?.furthest ?? null,
    })
    return { index: resume.index, furthest: resume.furthest, direction: 1 }
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [restored, setRestored] = useState(false)
  const [completed, setCompleted] = useState(false)

  const current = STEPS[nav.index]!
  const committed = useRef(snapshots(serverValues, dobLocked))
  const focusHeading = useRef(false)
  const navRef = useRef(nav)
  const allRef = useRef(all)
  useEffect(() => {
    navRef.current = nav
    allRef.current = all
  })

  const sync = useProgressSync({
    userId: initial.userId,
    step: current.id,
    furthest: STEPS[nav.furthest]!.id,
    values,
    enabled: restored && !completed,
  })

  // A refresh restores this tab's copy if it's newer than the server's (it can be, by a few keystrokes).
  // Runs once, before syncing starts, so the newer copy is never overwritten.
  useEffect(() => {
    const local = parseDraft(readSessionDraft(initial.userId))
    if (local && newerDraft(serverDraft, local) === local && local !== serverDraft) {
      // sessionStorage only exists in the browser, so this can't happen during the server render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValues(applyDraft(serverValues, local, catalogIds))
    }
    const id = STEPS[navRef.current.index]!.id
    if (new URLSearchParams(window.location.search).get('step') !== id) {
      window.history.replaceState(null, '', `?step=${id}`)
    }
    setRestored(true)
    // Deliberately once: this is the hand-off from the server render to the live form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /**
   * Moves to a step. `push` adds a history entry that remembers where it came from (so Back can return through
   * the browser and Forward still works), `replace` swaps the current entry, `none` is for popstate.
   */
  const goTo = useCallback((index: number, history: 'push' | 'replace' | 'none' = 'push') => {
    const target = STEPS[index]
    if (!target) return
    const from = navRef.current.index
    setNav((n) => ({ index, furthest: Math.max(n.furthest, index), direction: index >= n.index ? 1 : -1 }))
    setError(null)
    focusHeading.current = true
    if (history === 'push') window.history.pushState({ onboardingFrom: from }, '', `?step=${target.id}`)
    if (history === 'replace') window.history.replaceState({ onboardingFrom: null }, '', `?step=${target.id}`)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }, [])

  // The browser's back and forward buttons move between steps, but never past an unanswered required step.
  useEffect(() => {
    const onPop = () => {
      const id = new URLSearchParams(window.location.search).get('step')
      const max = maxReachableIndex(allRef.current, dobLocked, navRef.current.furthest)
      if (isStepId(id) && stepIndex(id) <= max) {
        if (stepIndex(id) !== navRef.current.index) goTo(stepIndex(id), 'none')
      } else {
        window.history.replaceState(null, '', `?step=${STEPS[navRef.current.index]!.id}`)
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [dobLocked, goTo])

  const set = <K extends keyof DraftValues>(key: K, value: DraftValues[K]) => setValues((v) => ({ ...v, [key]: value }))
  const setIntention = <K extends keyof IntentionsDraft>(key: K, value: IntentionsDraft[K]) =>
    setValues((v) => ({ ...v, intentions: { ...v.intentions, [key]: value } }))

  const isDirty = (group: CommitGroup) => snapshot(group, values, dobLocked) !== committed.current[group]

  /** Saves one group to the profile. Returns false when the flow must stop (an error, or the 18+ gate). */
  async function commit(group: CommitGroup): Promise<boolean> {
    const supabase = getSupabaseBrowser()
    const v = values
    switch (group) {
      case 'basics': {
        let birthdate = initial.birthdate
        if (!dobLocked) {
          const parsed = parseDob(v.dob)
          if ('error' in parsed) {
            setError(parsed.error)
            return false
          }
          birthdate = parsed.iso
        }
        const { data, error: rpcError } = await supabase.rpc('save_basics', {
          p_display_name: v.name.trim(),
          p_birthdate: birthdate!,
        })
        if (rpcError) throw rpcError
        if (data === 'underage') {
          sync.finish()
          setCompleted(true)
          await closeUnderageAction()
          router.replace('/age-restricted')
          return false
        }
        break
      }
      case 'identity': {
        const { error: rpcError } = await supabase.rpc('save_identity', {
          p_gender: v.identity.gender!,
          p_gender_identity: v.identity.genderIdentity.trim(),
          p_show_me: v.identity.showMe,
        })
        if (rpcError) throw rpcError
        break
      }
      case 'location': {
        const { error: rpcError } = await supabase.rpc('set_location', { p_city_id: v.city!.id })
        if (rpcError) throw rpcError
        break
      }
      case 'details': {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ height_cm: v.heightCm, job_title: v.jobTitle.trim() || null })
          .eq('id', initial.userId)
        if (updateError) throw updateError
        break
      }
      case 'intentions': {
        const { error: rpcError } = await supabase.rpc('set_intentions', {
          p_looking_for: v.intentions.looking_for!,
          p_kids: v.intentions.kids ?? undefined,
          p_drinking: v.intentions.drinking ?? undefined,
          p_smoking: v.intentions.smoking ?? undefined,
        })
        if (rpcError) throw rpcError
        break
      }
      case 'prompts': {
        const { error: rpcError } = await supabase.rpc('set_prompts', {
          p_answers: v.prompts.map((p) => ({ prompt_id: p!.prompt_id, answer: p!.answer.trim() })),
        })
        if (rpcError) throw rpcError
        break
      }
      case 'interests': {
        // set_interests also writes height and job, so it carries the current ones.
        const { error: rpcError } = await supabase.rpc('set_interests', {
          p_interests: v.interests,
          p_height_cm: v.heightCm ?? undefined,
          p_job_title: v.jobTitle.trim() || undefined,
        })
        if (rpcError) throw rpcError
        committed.current.details = snapshot('details', v, dobLocked)
        break
      }
    }
    committed.current[group] = snapshot(group, v, dobLocked)
    return true
  }

  /** Saves anything changed on an earlier step but left by Back or the browser, then completes the profile. */
  async function finish() {
    for (const group of GROUP_ORDER) {
      if (!isDirty(group)) continue
      const step = GROUP_STEP[group]
      if (!isStepValid(step, all, dobLocked)) {
        goTo(stepIndex(step))
        setError('This step changed and needs finishing before you’re done.')
        return
      }
      if (!(await commit(group))) return
    }
    const { error: rpcError } = await getSupabaseBrowser().rpc('complete_onboarding')
    if (rpcError) {
      if (errorCode(rpcError) === 'onboarding_incomplete') {
        goTo(firstBlockingIndex(all, dobLocked))
        setError(friendlyError(rpcError))
        return
      }
      throw rpcError
    }
    sync.finish()
    setCompleted(true)
    haptic([12, 60, 24])
    router.replace('/onboarding/welcome')
  }

  const valid = isStepValid(current.id, all, dobLocked)

  /** Back returns through the browser history when this entry was reached from the previous step. */
  function back() {
    const state: unknown = window.history.state
    const from = state && typeof state === 'object' && 'onboardingFrom' in state ? state.onboardingFrom : null
    if (from === nav.index - 1) window.history.back()
    else goTo(nav.index - 1, 'replace')
  }

  async function next() {
    if (!valid || busy) return
    setBusy(true)
    setError(null)
    try {
      const group = GROUP_OF[current.id]
      if (group && isDirty(group) && !(await commit(group))) return
      if (current.id === 'pledge') await finish()
      else goTo(nav.index + 1)
    } catch (err) {
      const message = friendlyError(err)
      setError(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  const answered =
    current.id === 'kids'
      ? values.intentions.kids !== null
      : current.id === 'drinking'
        ? values.intentions.drinking !== null
        : current.id === 'smoking'
          ? values.intentions.smoking !== null
          : current.id === 'details'
            ? values.heightCm !== null || values.jobTitle.trim() !== ''
            : true
  const cta =
    current.id === 'pledge'
      ? "I'm in"
      : current.id === 'photos' && photos.length < MIN_PHOTOS
        ? `Add ${MIN_PHOTOS - photos.length} more`
        : answered
          ? 'Continue'
          : 'Skip for now'

  const copy = COPY[current.id]
  const showSignal = ['goal', 'kids', 'drinking', 'smoking', 'interests'].includes(current.id)
  const interestLabel = (id: string) => catalog.interests.find((i) => i.id === id)?.label ?? id

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col">
        <header className="bg-background/90 sticky top-0 z-20 px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-3 backdrop-blur-xl">
          <div className="flex h-8 items-center justify-between">
            {nav.index > 0 ? (
              <button
                type="button"
                onClick={back}
                className="text-muted-foreground hover:text-foreground -ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-bold"
              >
                <ArrowLeft className="size-4" aria-hidden /> Back
              </button>
            ) : (
              <Logo markClassName="size-7" className="[&>span]:text-xl" />
            )}
            <SaveStatus status={sync.status} />
          </div>
          <div className="mt-3">
            <ChapterProgress current={nav.index} />
          </div>
        </header>

        <main className="flex-1 px-5 pt-5 pb-36">
          <AnimatePresence mode="wait" initial={false} custom={nav.direction}>
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: nav.direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: nav.direction * -40 }}
              transition={springs.sheet}
            >
              <h1
                tabIndex={-1}
                ref={(el) => {
                  if (el && focusHeading.current) {
                    focusHeading.current = false
                    el.focus({ preventScroll: true })
                  }
                }}
                className="font-display text-[2.5rem] leading-[1.04] font-semibold text-balance outline-none"
              >
                {copy.title}
              </h1>
              <p className="text-muted-foreground mt-2 text-base text-pretty">{copy.sub}</p>

              {showSignal ? <SignalMeter values={values} className="mt-5" /> : null}

              <div className="mt-7">
                {current.id === 'basics' ? (
                  <div className="flex flex-col gap-7">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="first-name">First name</Label>
                      <Input
                        id="first-name"
                        autoComplete="given-name"
                        maxLength={NAME_MAX}
                        value={values.name}
                        onChange={(e) => set('name', e.target.value)}
                        placeholder="Your first name"
                        className="h-14 text-xl font-bold"
                        aria-describedby="first-name-hint"
                      />
                      <p id="first-name-hint" className="text-muted-foreground text-sm">
                        This is how you&apos;ll appear. Letters only, no emojis.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className="text-foreground text-sm font-semibold">Birthday</span>
                      {dobLocked && initial.birthdate ? (
                        <div className="bg-muted flex items-center gap-3 rounded-2xl p-4">
                          <Lock className="text-muted-foreground size-5" aria-hidden />
                          <div>
                            <p className="font-bold">{formatDob(initial.birthdate)}</p>
                            <p className="text-muted-foreground text-sm">
                              Locked in. Contact support if it&apos;s wrong.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <DobInput value={values.dob} onChange={(dob) => set('dob', dob)} />
                          <FieldHint>{brand.name} is 18+. Your birthday can&apos;t be changed later.</FieldHint>
                        </>
                      )}
                    </div>
                    <p className="text-muted-foreground flex items-center gap-2 text-sm">
                      <Check className="text-success size-4" aria-hidden /> Everything saves as you go, so you can
                      finish later.
                    </p>
                  </div>
                ) : null}

                {current.id === 'identity' ? (
                  <div className="flex flex-col gap-8">
                    <div>
                      <RadioCards
                        legend="I am a…"
                        layout="grid-3"
                        options={GENDERS.map((g) => ({ value: g.value, label: g.label }))}
                        value={values.identity.gender}
                        onChange={(gender) => set('identity', { ...values.identity, gender })}
                      />
                      <div className="mt-4 flex flex-col gap-2">
                        <Label htmlFor="gender-identity">
                          More specific?{' '}
                          <span className="text-muted-foreground font-normal">(optional, shown on your profile)</span>
                        </Label>
                        <Input
                          id="gender-identity"
                          maxLength={40}
                          placeholder="e.g. trans woman, genderfluid"
                          value={values.identity.genderIdentity}
                          onChange={(e) => set('identity', { ...values.identity, genderIdentity: e.target.value })}
                        />
                      </div>
                    </div>
                    <CheckCards
                      legend="Show me"
                      describedBy="show-me-hint"
                      options={GENDERS.map((g) => ({ value: g.value, label: g.plural }))}
                      value={values.identity.showMe}
                      onChange={(showMe) => set('identity', { ...values.identity, showMe })}
                      footer={
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              set('identity', {
                                ...values.identity,
                                showMe:
                                  values.identity.showMe.length === GENDERS.length ? [] : GENDERS.map((g) => g.value),
                              })
                            }
                            className="text-link mt-3 text-sm font-bold hover:underline"
                          >
                            {values.identity.showMe.length === GENDERS.length ? 'Clear' : 'Everyone'}
                          </button>
                          <p id="show-me-hint" className="text-muted-foreground mt-2 text-sm">
                            Preferences are mutual: you only see people who&apos;d also want to see you.
                          </p>
                        </>
                      }
                    />
                  </div>
                ) : null}

                {current.id === 'location' ? (
                  <CityPicker value={values.city} onChange={(city) => set('city', city)} />
                ) : null}

                {current.id === 'details' ? (
                  <div className="grid gap-5">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="job">Job</Label>
                      <Input
                        id="job"
                        maxLength={JOB_MAX}
                        value={values.jobTitle}
                        onChange={(e) => set('jobTitle', e.target.value)}
                        placeholder="e.g. Nurse, or what you're studying"
                        autoComplete="organization-title"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="height">Height</Label>
                      <select
                        id="height"
                        value={values.heightCm ?? ''}
                        onChange={(e) => set('heightCm', e.target.value ? Number(e.target.value) : null)}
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
                  </div>
                ) : null}

                {current.id === 'goal' ? (
                  <div className="flex flex-col gap-5">
                    <RadioCards
                      legend="What you're looking for"
                      legendClassName="sr-only"
                      describedBy="goal-insight"
                      options={GOAL_ORDER.map((g) => ({
                        value: g,
                        label: GOALS[g].label,
                        hint: GOALS[g].hint,
                        emoji: GOALS[g].emoji,
                      }))}
                      value={values.intentions.looking_for}
                      onChange={(goal) => setIntention('looking_for', goal)}
                    />
                    <QuizInsight
                      id="goal-insight"
                      question="looking_for"
                      answer={values.intentions.looking_for}
                      shares={shares}
                    />
                  </div>
                ) : null}

                {current.id === 'kids' ? (
                  <div className="flex flex-col gap-5">
                    <RadioCards
                      legend="Kids"
                      legendClassName="sr-only"
                      layout="grid-2"
                      describedBy="kids-insight"
                      options={KIDS_ORDER.map((k) => ({ value: k, label: KIDS[k].label }))}
                      value={values.intentions.kids}
                      onChange={(kids) => setIntention('kids', kids)}
                      noneLabel="Prefer not to say"
                    />
                    <QuizInsight id="kids-insight" question="kids" answer={values.intentions.kids} shares={shares} />
                  </div>
                ) : null}

                {current.id === 'photos' ? <PhotoStep initial={photos} onChange={setPhotos} /> : null}

                {current.id === 'prompts' ? (
                  <PromptComposer
                    prompts={catalog.prompts}
                    value={values.prompts}
                    onChange={(prompts) => set('prompts', prompts)}
                  />
                ) : null}

                {current.id === 'drinking' ? (
                  <div className="flex flex-col gap-5">
                    <RadioCards
                      legend="Drinking"
                      legendClassName="sr-only"
                      layout="grid-3"
                      describedBy="drinking-insight"
                      options={HABIT_ORDER.map((h) => ({ value: h, label: DRINKING[h].option }))}
                      value={values.intentions.drinking}
                      onChange={(drinking) => setIntention('drinking', drinking)}
                      noneLabel="Prefer not to say"
                    />
                    <QuizInsight
                      id="drinking-insight"
                      question="drinking"
                      answer={values.intentions.drinking}
                      shares={shares}
                    />
                  </div>
                ) : null}

                {current.id === 'smoking' ? (
                  <div className="flex flex-col gap-5">
                    <RadioCards
                      legend="Smoking"
                      legendClassName="sr-only"
                      layout="grid-3"
                      describedBy="smoking-insight"
                      options={HABIT_ORDER.map((h) => ({ value: h, label: SMOKING[h].option }))}
                      value={values.intentions.smoking}
                      onChange={(smoking) => setIntention('smoking', smoking)}
                      noneLabel="Prefer not to say"
                    />
                    <QuizInsight
                      id="smoking-insight"
                      question="smoking"
                      answer={values.intentions.smoking}
                      shares={shares}
                    />
                  </div>
                ) : null}

                {current.id === 'interests' ? (
                  <div className="flex flex-col gap-6">
                    <p className="text-sm font-bold tabular-nums" aria-live="polite">
                      {values.interests.length} picked
                      <span className="text-muted-foreground font-semibold">
                        {values.interests.length < INTERESTS_MIN
                          ? ` · ${INTERESTS_MIN - values.interests.length} more to go`
                          : ` · up to ${INTERESTS_MAX}`}
                      </span>
                    </p>
                    <InterestPicker
                      interests={catalog.interests}
                      value={values.interests}
                      onChange={(interests) => set('interests', interests)}
                      max={INTERESTS_MAX}
                    />
                    <QuizInsight
                      question="interests"
                      answer={values.interests.at(-1) ?? null}
                      answerLabel={values.interests.length ? interestLabel(values.interests.at(-1)!) : undefined}
                      shares={shares}
                    />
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
              variant={answered || current.id === 'pledge' ? 'primary' : 'outline'}
              className={cn('w-full', current.id === 'pledge' && 'animate-pulse-glow')}
              disabled={!valid}
              loading={busy}
              onClick={next}
            >
              {cta}
            </Button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}

function SaveStatus({ status }: { status: SyncStatus }) {
  if (status === 'idle') return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-bold',
        status === 'offline' ? 'text-accent' : 'text-muted-foreground',
      )}
    >
      {status === 'offline' ? (
        <>
          <CloudOff className="size-3.5" aria-hidden /> Saved on this device
        </>
      ) : status === 'saving' ? (
        'Saving…'
      ) : (
        <>
          <Check className="size-3.5" aria-hidden /> Saved
        </>
      )}
    </span>
  )
}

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
          transition={{ ...springs.smooth, delay: stagger(i, 0.06) }}
          className="border-border bg-card flex gap-4 rounded-2xl border p-4"
        >
          <span className="font-display text-link text-3xl leading-none font-semibold" aria-hidden>
            {i + 1}
          </span>
          <div>
            <p className="text-base font-extrabold">{title}</p>
            <p className="text-muted-foreground text-sm">{body}</p>
          </div>
        </motion.li>
      ))}
    </ol>
  )
}
