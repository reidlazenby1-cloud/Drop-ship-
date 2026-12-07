'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, Eye, Lightbulb, ShieldCheck, Sun, Smile, Footprints, CalendarClock, Sparkles } from 'lucide-react'
import { PhotoManager } from '@/components/profile/photo-manager'
import type { MyPhoto } from '@/lib/data/me'
import { MAX_PHOTOS, MIN_PHOTOS } from '@/lib/photos'
import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'
import {
  PHOTO_TIPS,
  RECOMMENDED_PHOTOS,
  differenceHash,
  meanLuminance,
  photoGuidance,
  photoObservations,
  type PhotoAnalysis,
} from './photo-coach'

const TIP_ICONS = { cover: Camera, smile: Smile, light: Sun, doing: Sparkles, full: Footprints, recent: CalendarClock }

/** Measures a photo on the device: average brightness and a 64-bit difference hash. Never uploads anything. */
async function analyze(photo: MyPhoto): Promise<PhotoAnalysis | null> {
  const url = photo.thumbUrl ?? photo.url
  if (!url) return null
  const res = await fetch(url, { cache: 'force-cache' })
  if (!res.ok) return null
  const bitmap = await createImageBitmap(await res.blob())
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    canvas.width = 32
    canvas.height = 40
    ctx.drawImage(bitmap, 0, 0, 32, 40)
    const luminance = meanLuminance(ctx.getImageData(0, 0, 32, 40).data)
    canvas.width = 9
    canvas.height = 8
    ctx.drawImage(bitmap, 0, 0, 9, 8)
    const hash = differenceHash(ctx.getImageData(0, 0, 9, 8).data)
    return { id: photo.id, luminance, hash }
  } finally {
    bitmap.close()
  }
}

function usePhotoAnalyses(photos: MyPhoto[]) {
  const [analyses, setAnalyses] = useState<ReadonlyMap<string, PhotoAnalysis>>(new Map())
  // Each photo is measured once; ids never change, so results stay valid as photos are reordered.
  const started = useRef(new Set<string>())
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    for (const photo of photos) {
      if (started.current.has(photo.id)) continue
      started.current.add(photo.id)
      analyze(photo)
        .then((result) => {
          if (result && mounted.current) setAnalyses((current) => new Map(current).set(result.id, result))
        })
        // A photo we can't measure just gets no observation.
        .catch(() => undefined)
    }
  }, [photos])
  return analyses
}

/**
 * Photos with a coach: a live count against the minimum (3) and the recommendation (4+), what the device
 * could measure (dark photos, near-duplicates), and tips we can't check for you, phrased as tips.
 * Upload, cropping, ordering and review are the profile's own photo manager, unchanged.
 */
export function PhotoStep({ initial, onChange }: { initial: MyPhoto[]; onChange: (photos: MyPhoto[]) => void }) {
  const [photos, setPhotos] = useState<MyPhoto[]>(initial)
  const analyses = usePhotoAnalyses(photos)
  const count = photos.length
  const guidance = photoGuidance(count)
  const observations = photoObservations(
    photos.map((p) => p.id),
    analyses,
  )
  const pending = photos.some((p) => p.status === 'pending')

  return (
    <div className="flex flex-col gap-5">
      <div
        className={cn(
          'rounded-2xl border-2 p-4 transition-colors',
          guidance.tone === 'required' && 'border-border bg-card',
          guidance.tone === 'encourage' && 'border-gold/60 bg-gold/10',
          (guidance.tone === 'good' || guidance.tone === 'full') && 'border-success/40 bg-success/10',
        )}
      >
        <div className="flex items-center gap-1.5" aria-hidden>
          {Array.from({ length: MAX_PHOTOS }, (_, i) => (
            <span
              key={i}
              className={cn(
                'relative h-2 flex-1 overflow-hidden rounded-full',
                i < MIN_PHOTOS ? 'bg-foreground/15' : 'bg-foreground/8',
                i === RECOMMENDED_PHOTOS - 1 && 'ring-gold/70 ring-1 ring-offset-1 ring-offset-transparent',
              )}
            >
              <motion.span
                className={cn('absolute inset-0 rounded-full', i < MIN_PHOTOS ? 'bg-primary' : 'bg-success')}
                initial={false}
                animate={{ scaleX: i < count ? 1 : 0 }}
                style={{ originX: 0 }}
                transition={springs.snappy}
              />
            </span>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true" className="mt-3">
          <p className="font-extrabold">
            {guidance.title}
            <span className="text-muted-foreground ml-2 text-sm font-bold tabular-nums">
              {count} of {MAX_PHOTOS}
            </span>
          </p>
          <p className="text-muted-foreground mt-0.5 text-sm">{guidance.body}</p>
        </div>
      </div>

      <PhotoManager
        initial={initial}
        minRequired={0}
        onChange={(next) => {
          setPhotos(next)
          onChange(next)
        }}
      />

      <AnimatePresence initial={false}>
        {observations.length > 0 ? (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2 overflow-hidden"
            aria-label="What we noticed"
          >
            {observations.map((o) => (
              <li key={o.id} className="bg-muted flex gap-2.5 rounded-2xl p-3 text-sm">
                <Eye className="text-link mt-0.5 size-4 shrink-0" aria-hidden /> {o.text}
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>

      <section aria-labelledby="photo-tips" className="border-border rounded-2xl border p-4">
        <h2 id="photo-tips" className="flex items-center gap-2 text-sm font-extrabold">
          <Lightbulb className="text-gold size-4" aria-hidden /> Photo tips
        </h2>
        <ul className="mt-3 grid gap-2.5 text-sm sm:grid-cols-2">
          {PHOTO_TIPS.map((tip) => {
            const Icon = TIP_ICONS[tip.id]
            return (
              <li key={tip.id} className="flex gap-2.5">
                <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
                {tip.text}
              </li>
            )
          })}
        </ul>
        <p className="text-muted-foreground border-border mt-4 flex gap-2.5 border-t pt-3 text-sm">
          <ShieldCheck className="text-link mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            A person reviews every photo before anyone sees it. No nudity, no kids, and your cover has to be you.
            {pending ? ' Photos marked “In review” are waiting their turn.' : ''}
          </span>
        </p>
      </section>
    </div>
  )
}
