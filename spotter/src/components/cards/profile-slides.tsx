'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Briefcase, Heart, MapPin, Ruler, Sparkles } from 'lucide-react'
import type { CardPhoto, CardPrompt, ProfileCard, ViewerSummary } from '@/lib/types'
import { publicPhotoUrl } from '@/lib/photos'
import { LEVELS, WINDOWS, syncFacts, syncHeadline, scoreTier } from '@/lib/training'
import { cn, formatDistance, formatHeight } from '@/lib/utils'
import { SplitStrip } from '@/components/profile/training-editor'
import { ScoreRing } from './score-ring'

type Slide =
  | { kind: 'photo'; photo: CardPhoto; photoIndex: number }
  | { kind: 'prompt'; prompt: CardPrompt; promptIndex: number }
  | { kind: 'details' }

/** Photos with prompts between them (photo, prompt, photo, prompt...), then a Split Sync details slide. */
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

export function ProfileSlides({
  card,
  viewer,
  interestLabels,
  styleLabels,
  mode,
  onLikeItem,
  className,
  index: controlledIndex,
  onIndexChange,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  interestLabels: Record<string, { label: string; emoji: string }>
  styleLabels: Record<string, { label: string; emoji: string }>
  mode: 'deck' | 'full'
  onLikeItem?: (target: LikeTarget) => void
  className?: string
  index?: number
  onIndexChange?: (index: number) => void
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

  const facts = useMemo(
    () =>
      syncFacts(
        { split: viewer.split, window: viewer.train_window, styles: viewer.train_styles },
        { split: card.split, window: card.train_window, styles: card.train_styles },
      ),
    [viewer, card],
  )
  const headline = card.score ? syncHeadline(facts) : null

  return (
    <div className={cn('bg-iron-900 relative isolate size-full overflow-hidden text-white select-none', className)}>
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
            <PhotoSlide photo={slide.photo} alt={`${card.name}, photo ${slide.photoIndex + 1}`} eager={index === 0} />
          ) : slide.kind === 'prompt' ? (
            <PromptSlide prompt={slide.prompt} tone={slide.promptIndex % 2 === 0 ? 'volt' : 'iron'} />
          ) : (
            <DetailsSlide
              card={card}
              viewer={viewer}
              facts={facts}
              interestLabels={interestLabels}
              styleLabels={styleLabels}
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
              <h2 className="font-display truncate text-[2.6rem] leading-[0.9] font-black tracking-tight uppercase">
                {card.name} <span className="font-extrabold text-white/85">{card.age}</span>
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-white/85">
                {card.city ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {formatDistance(card.distance_km, viewer.distance_unit) ?? card.city}
                  </span>
                ) : null}
                {card.active_recently ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="bg-volt-400 size-2 rounded-full shadow-[0_0_8px_#d4ff3a]" /> Active today
                  </span>
                ) : null}
              </div>
              {headline && slide.photoIndex === 0 ? (
                <p className="bg-volt-400 text-iron-950 mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold">
                  <Sparkles className="size-3.5" />
                  {headline}
                </p>
              ) : null}
            </div>
            {card.score ? <ScoreRing value={card.score.total} label="match" className="shrink-0" /> : null}
          </div>
        </div>
      ) : null}

      {card.superliked_you && index === 0 ? (
        <div className="bg-plate-red pointer-events-none absolute top-6 left-4 z-20 rounded-full px-3 py-1 text-xs font-black tracking-wider text-white uppercase shadow-lg">
          Maxed out on you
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
            'text-plate-red absolute right-4 z-30 flex size-14 items-center justify-center rounded-full bg-white shadow-xl',
            slide.kind === 'photo' ? 'bottom-32' : 'bottom-6',
          )}
        >
          <Heart className="size-7 fill-current" />
        </motion.button>
      ) : null}
    </div>
  )
}

function PhotoSlide({ photo, alt, eager }: { photo: CardPhoto; alt: string; eager: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={publicPhotoUrl(photo.path) ?? ''}
      alt={alt}
      width={photo.width}
      height={photo.height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className="size-full object-cover"
      style={{ backgroundImage: `url(${photo.blur})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    />
  )
}

function PromptSlide({ prompt, tone }: { prompt: CardPrompt; tone: 'volt' | 'iron' }) {
  const long = prompt.answer.length > 110
  return (
    <div
      className={cn(
        'grain flex size-full flex-col justify-center px-7 pt-14 pb-10',
        tone === 'volt' ? 'bg-volt-400 text-iron-950' : 'bg-iron-950 text-iron-50',
      )}
    >
      <p
        className={cn(
          'text-sm font-black tracking-[0.18em] uppercase',
          tone === 'volt' ? 'text-iron-950/70' : 'text-volt-400',
        )}
      >
        {prompt.prompt}
      </p>
      <p
        className={cn(
          'font-display mt-4 leading-[0.95] font-black text-balance uppercase',
          long ? 'text-[2.1rem]' : prompt.answer.length > 60 ? 'text-[2.7rem]' : 'text-[3.3rem]',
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
  facts,
  interestLabels,
  styleLabels,
  scrollable,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  facts: ReturnType<typeof syncFacts>
  interestLabels: Record<string, { label: string; emoji: string }>
  styleLabels: Record<string, { label: string; emoji: string }>
  scrollable: boolean
}) {
  const tier = card.score ? scoreTier(card.score.total) : null
  const shared = new Set(viewer.interests)
  return (
    <div
      className={cn(
        'bg-iron-950 text-iron-50 size-full px-5 pt-10 pb-28',
        scrollable ? 'overflow-y-auto' : 'overflow-hidden',
      )}
    >
      <div className="flex items-center gap-4">
        {card.score ? <ScoreRing value={card.score.total} label="match" size="lg" /> : null}
        <div>
          <p className="text-volt-400 text-xs font-black tracking-[0.2em] uppercase">Split Sync</p>
          <h3 className="font-display text-4xl leading-none font-black uppercase">{tier?.label ?? card.name}</h3>
        </div>
      </div>

      {card.score ? (
        <div className="mt-5 grid gap-2">
          <Bar label="Training split" value={card.score.sync} />
          <Bar label="Interests" value={card.score.interests} />
          <Bar label="Prompts" value={card.score.prompts} />
        </div>
      ) : null}

      {card.split.length === 7 ? (
        <div className="mt-6 grid gap-3 rounded-3xl bg-white/5 p-4">
          <div>
            <p className="text-iron-300 mb-2 text-xs font-bold tracking-wider uppercase">{card.name}&apos;s week</p>
            <SplitStrip split={card.split} compareTo={viewer.split} />
          </div>
          {viewer.split.length === 7 ? (
            <div>
              <p className="text-iron-300 mb-2 text-xs font-bold tracking-wider uppercase">Yours</p>
              <SplitStrip split={viewer.split} compareTo={card.split} />
            </div>
          ) : null}
          <ul className="text-iron-200 mt-1 grid gap-1.5 text-sm">
            {facts.sameDays.length ? <li>💪 Same session {facts.sameDays.map((d) => d.day).join(', ')}</li> : null}
            {facts.sharedRest.length ? (
              <li>🍷 Both rest {facts.sharedRest.join(' & ')}: date night&apos;s open</li>
            ) : null}
            {facts.sameWindow ? <li>⏰ Both train {WINDOWS[facts.sameWindow].time}</li> : null}
            {facts.sharedStyles.length ? (
              <li>🏋️ Both into {facts.sharedStyles.map((s) => styleLabels[s]?.label ?? s).join(', ')}</li>
            ) : null}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        {card.train_window ? <Fact>⏰ {WINDOWS[card.train_window].label}</Fact> : null}
        {card.train_level ? <Fact>📈 {LEVELS[card.train_level].label}</Fact> : null}
        {card.train_styles.map((s) => (
          <Fact key={s}>
            {styleLabels[s]?.emoji} {styleLabels[s]?.label ?? s}
          </Fact>
        ))}
      </div>

      {card.interests.length ? (
        <div className="mt-6">
          <p className="text-iron-300 mb-2 text-xs font-bold tracking-wider uppercase">Into</p>
          <div className="flex flex-wrap gap-2">
            {card.interests.map((i) => (
              <span
                key={i}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-bold',
                  shared.has(i) ? 'bg-volt-400 text-iron-950' : 'text-iron-100 bg-white/10',
                )}
              >
                {interestLabels[i]?.emoji} {interestLabels[i]?.label ?? i}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="text-iron-200 mt-6 grid gap-2 text-sm">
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
        {card.gender_identity ? <p className="text-iron-300">{card.gender_identity}</p> : null}
      </div>
    </div>
  )
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
      <span className="text-iron-300 font-semibold">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-white/10">
        <motion.span
          className="bg-volt-400 block h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.1 }}
        />
      </span>
      <span className="text-right font-black tabular-nums">{value}</span>
    </div>
  )
}

function Fact({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">{children}</span>
}
