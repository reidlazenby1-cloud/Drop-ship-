'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Briefcase, Heart, MapPin, Ruler, Sparkles, Star } from 'lucide-react'
import type { CardPhoto, CardPrompt, ProfileCard, ViewerSummary } from '@/lib/types'
import { publicPhotoUrl } from '@/lib/photos'
import { DRINKING, GOALS, KIDS, SMOKING, matchReasons, scoreTier } from '@/lib/compat'
import { brand } from '@/config/brand'
import { cn, formatDistance, formatHeight } from '@/lib/utils'
import { SamePageOrb } from './same-page-orb'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { springs } from '@/lib/motion'

type Slide =
  | { kind: 'photo'; photo: CardPhoto; photoIndex: number }
  | { kind: 'prompt'; prompt: CardPrompt; promptIndex: number }
  | { kind: 'details' }

/** Photos with prompts between them (photo, prompt, photo, prompt...), then the Same Page details slide. */
export function buildSlides(card: ProfileCard): Slide[] {
  const slides: Slide[] = []
  const photos = card.photos
  const prompts = card.prompts
  const max = Math.max(photos.length, prompts.length)
  for (let i = 0; i < max; i++) {
    if (photos[i]) slides.push({ kind: 'photo', photo: photos[i]!, photoIndex: i })
    if (prompts[i]) slides.push({ kind: 'prompt', prompt: prompts[i]!, promptIndex: i })
  }
  slides.push({ kind: 'details' })
  return slides
}

export type LikeTarget = { kind: 'photo'; photo: CardPhoto } | { kind: 'prompt'; prompt: CardPrompt }

type InterestLabels = Record<string, { label: string; emoji: string }>

export function ProfileSlides({
  card,
  viewer,
  interestLabels,
  mode,
  onLikeItem,
  className,
  index: controlledIndex,
  onIndexChange,
  priority = false,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  interestLabels: InterestLabels
  mode: 'deck' | 'full'
  onLikeItem?: (target: LikeTarget) => void
  className?: string
  index?: number
  onIndexChange?: (index: number) => void
  /** The card most likely to be the largest paint (the top of the deck): fetch its first photo first. */
  priority?: boolean
}) {
  const slides = useMemo(() => buildSlides(card), [card])
  const [internalIndex, setInternalIndex] = useState(0)
  const index = Math.min(controlledIndex ?? internalIndex, slides.length - 1)
  const setIndex = (i: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, i))
    if (onIndexChange) onIndexChange(next)
    else setInternalIndex(next)
  }
  const slide = slides[index]!

  // Warm the next photo so taps feel instant.
  useEffect(() => {
    const nextPhoto = slides.slice(index + 1).find((s) => s.kind === 'photo')
    if (nextPhoto && nextPhoto.kind === 'photo') {
      const img = new Image()
      img.src = publicPhotoUrl(nextPhoto.photo.path) ?? ''
    }
  }, [index, slides])

  const reasons = useMemo(
    () => (card.score ? matchReasons(viewer, card, card.score, (id) => interestLabels[id]?.label ?? id) : []),
    [viewer, card, interestLabels],
  )
  const goal = card.looking_for ? GOALS[card.looking_for] : null

  return (
    <div className={cn('bg-ink-900 relative isolate size-full overflow-hidden text-white select-none', className)}>
      {/* Progress segments */}
      <div className="absolute inset-x-2 top-2 z-30 flex gap-1" aria-hidden>
        {slides.map((s, i) => (
          <span
            key={i}
            className={cn('h-1 flex-1 rounded-full transition-colors', i <= index ? 'bg-white' : 'bg-white/30')}
          />
        ))}
      </div>

      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={index}
          className="absolute inset-0"
          initial={{ opacity: 0.4, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {slide.kind === 'photo' ? (
            <PhotoSlide
              photo={slide.photo}
              alt={`${card.name}, photo ${slide.photoIndex + 1}`}
              eager={index === 0}
              priority={priority && index === 0}
            />
          ) : slide.kind === 'prompt' ? (
            <PromptSlide prompt={slide.prompt} tone={slide.promptIndex % 2 === 0 ? 'rose' : 'cream'} />
          ) : (
            <DetailsSlide
              card={card}
              viewer={viewer}
              reasons={reasons}
              interestLabels={interestLabels}
              scrollable={mode === 'full'}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Tap zones: left third goes back, the rest goes forward. */}
      {slide.kind !== 'details' || mode === 'deck' ? (
        <div className="absolute inset-0 z-10 flex" aria-hidden={mode === 'deck'}>
          <button
            type="button"
            tabIndex={mode === 'full' ? 0 : -1}
            aria-label="Previous"
            className="h-full w-1/3 cursor-w-resize"
            onClick={(e) => {
              e.stopPropagation()
              setIndex(index - 1)
            }}
          />
          <button
            type="button"
            tabIndex={mode === 'full' ? 0 : -1}
            aria-label="Next"
            className="h-full w-2/3 cursor-e-resize"
            onClick={(e) => {
              e.stopPropagation()
              setIndex(index + 1)
            }}
          />
        </div>
      ) : (
        <button
          type="button"
          aria-label="Back to photos"
          onClick={() => setIndex(0)}
          className="absolute top-6 left-3 z-30 rounded-full bg-black/40 px-3 py-1 text-xs font-bold backdrop-blur"
        >
          ← Photos
        </button>
      )}

      {/* Identity overlay on photo slides */}
      {slide.kind === 'photo' ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-5 pt-24 pb-5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display truncate text-[2.4rem] leading-none font-semibold">
                {card.name} <span className="font-normal text-white/85">{card.age}</span>
                {card.verified ? <VerifiedBadge className="ml-1.5 size-[0.7em]" /> : null}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-white/85">
                {goal ? (
                  <span className="inline-flex items-center gap-1">
                    <span aria-hidden>{goal.emoji}</span> {goal.short}
                  </span>
                ) : null}
                {card.city ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {formatDistance(card.distance_km, viewer.distance_unit) ?? card.city}
                  </span>
                ) : null}
                {card.active_recently ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153)]" /> Active
                    today
                  </span>
                ) : null}
              </div>
              {reasons[0] && slide.photoIndex === 0 ? (
                <p className="text-ink-950 mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-extrabold">
                  <Sparkles className="text-brand-600 size-3.5" />
                  {reasons[0]}
                </p>
              ) : null}
            </div>
            {card.score ? <SamePageOrb value={card.score.total} label="match" className="shrink-0" /> : null}
          </div>
        </div>
      ) : null}

      {card.superliked_you && index === 0 ? (
        <div className="bg-gold text-ink-950 pointer-events-none absolute top-6 left-4 z-20 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold shadow-lg">
          <Star className="size-3.5 fill-current" /> Starred you
        </div>
      ) : card.new_here && index === 0 ? (
        <div className="pointer-events-none absolute top-6 left-4 z-20 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/35 px-3 py-1 text-xs font-extrabold text-white shadow-lg backdrop-blur-md">
          <Sparkles className="size-3.5" /> New here
        </div>
      ) : null}

      {mode === 'full' && onLikeItem && (slide.kind === 'photo' || slide.kind === 'prompt') ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          whileHover={{ scale: 1.06 }}
          onClick={(e) => {
            e.stopPropagation()
            onLikeItem(
              slide.kind === 'photo' ? { kind: 'photo', photo: slide.photo } : { kind: 'prompt', prompt: slide.prompt },
            )
          }}
          aria-label={slide.kind === 'photo' ? 'Like this photo' : 'Like this prompt'}
          className={cn(
            'text-brand-600 absolute right-4 z-30 flex size-14 items-center justify-center rounded-full bg-white shadow-xl',
            slide.kind === 'photo' ? 'bottom-32' : 'bottom-6',
          )}
        >
          <Heart className="size-7 fill-current" />
        </motion.button>
      ) : null}
    </div>
  )
}

function PhotoSlide({
  photo,
  alt,
  eager,
  priority,
}: {
  photo: CardPhoto
  alt: string
  eager: boolean
  priority: boolean
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={publicPhotoUrl(photo.path) ?? ''}
      alt={alt}
      width={photo.width}
      height={photo.height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      draggable={false}
      className="size-full object-cover"
      style={{ backgroundImage: `url(${photo.blur})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    />
  )
}

function PromptSlide({ prompt, tone }: { prompt: CardPrompt; tone: 'rose' | 'cream' }) {
  const long = prompt.answer.length > 110
  return (
    <div
      className={cn(
        'grain flex size-full flex-col justify-center px-7 pt-14 pb-10',
        tone === 'rose' ? 'bg-brand-600 text-white' : 'bg-cream text-ink-950',
      )}
    >
      <p
        className={cn(
          'text-sm font-extrabold tracking-[0.12em] uppercase',
          tone === 'rose' ? 'text-white/75' : 'text-brand-700',
        )}
      >
        {prompt.prompt}
      </p>
      <p
        className={cn(
          'font-display mt-4 leading-[1.05] font-medium text-balance',
          long ? 'text-[1.9rem]' : prompt.answer.length > 60 ? 'text-[2.4rem]' : 'text-[2.9rem]',
        )}
      >
        {prompt.answer}
      </p>
    </div>
  )
}

function DetailsSlide({
  card,
  viewer,
  reasons,
  interestLabels,
  scrollable,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  reasons: string[]
  interestLabels: InterestLabels
  scrollable: boolean
}) {
  const tier = card.score ? scoreTier(card.score.total) : null
  const shared = new Set(viewer.interests)
  const basics = [
    card.looking_for ? { icon: GOALS[card.looking_for].emoji, text: GOALS[card.looking_for].label } : null,
    card.kids ? { icon: '👶', text: KIDS[card.kids].label } : null,
    card.drinking ? { icon: '🍷', text: DRINKING[card.drinking].label } : null,
    card.smoking ? { icon: '🚭', text: SMOKING[card.smoking].label } : null,
  ].filter((b) => b !== null)

  return (
    <div
      className={cn(
        'bg-ink-950 text-ink-50 size-full px-5 pt-10 pb-28',
        scrollable ? 'overflow-y-auto' : 'overflow-hidden',
      )}
    >
      <div className="flex items-center gap-4">
        {card.score ? <SamePageOrb value={card.score.total} label="match" size="lg" /> : null}
        <div>
          <p className="text-brand-300 text-xs font-extrabold tracking-[0.14em] uppercase">{brand.signatureFeature}</p>
          <h3 className="font-display text-[2.1rem] leading-[1.05] font-semibold">{tier?.label ?? card.name}</h3>
        </div>
      </div>

      {card.score ? (
        <div className="mt-5 grid gap-2">
          <Bar label="Looking for" value={card.score.goal} />
          <Bar label="Lifestyle" value={card.score.lifestyle} />
          <Bar label="Interests" value={card.score.interests} />
          <Bar label="Prompts" value={card.score.prompts} />
        </div>
      ) : null}

      {reasons.length ? (
        <ul className="mt-6 grid gap-2 rounded-3xl bg-white/5 p-4 text-sm">
          {reasons.map((reason) => (
            <li key={reason} className="text-ink-100 flex items-start gap-2">
              <Heart className="text-brand-400 mt-0.5 size-4 shrink-0 fill-current" aria-hidden />
              {reason}
            </li>
          ))}
        </ul>
      ) : null}

      {basics.length ? (
        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          {basics.map((b) => (
            <Fact key={b.text}>
              <span aria-hidden>{b.icon}</span> {b.text}
            </Fact>
          ))}
        </div>
      ) : null}

      {card.interests.length ? (
        <div className="mt-6">
          <p className="text-ink-300 mb-2 text-xs font-bold tracking-wider uppercase">Into</p>
          <div className="flex flex-wrap gap-2">
            {card.interests.map((i) => (
              <span
                key={i}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-bold',
                  shared.has(i) ? 'bg-brand-600 text-white' : 'text-ink-100 bg-white/10',
                )}
              >
                {interestLabels[i]?.emoji} {interestLabels[i]?.label ?? i}
              </span>
            ))}
          </div>
          {card.score?.shared_interests.length ? (
            <p className="text-ink-400 mt-2 text-xs">Highlighted: you&apos;re both into it.</p>
          ) : null}
        </div>
      ) : null}

      <div className="text-ink-200 mt-6 grid gap-2 text-sm">
        {card.job_title ? (
          <p className="inline-flex items-center gap-2">
            <Briefcase className="size-4" /> {card.job_title}
          </p>
        ) : null}
        {card.height_cm ? (
          <p className="inline-flex items-center gap-2">
            <Ruler className="size-4" /> {formatHeight(card.height_cm, viewer.distance_unit)}
          </p>
        ) : null}
        {card.city ? (
          <p className="inline-flex items-center gap-2">
            <MapPin className="size-4" /> {card.city}
          </p>
        ) : null}
        {card.gender_identity ? <p className="text-ink-300">{card.gender_identity}</p> : null}
      </div>
    </div>
  )
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3 text-sm">
      <span className="text-ink-300 font-semibold">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-white/10">
        <motion.span
          className="bg-brand-400 block h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ ...springs.gentle, delay: 0.1 }}
        />
      </span>
      <span className="text-right font-extrabold tabular-nums">{value}</span>
    </div>
  )
}

function Fact({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">{children}</span>
}
