'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, BadgeCheck, Camera, Clock, Eye, RotateCcw, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { poseFor, type VerificationState } from '@/lib/verification'
import { cn } from '@/lib/utils'

const spring = { type: 'spring', visualDuration: 0.5, bounce: 0.25 } as const

type Shot = { blob: Blob; url: string }

/**
 * Selfie verification: get a random pose, copy it on camera, send it to a moderator. The selfie is
 * only ever seen by the review team and is deleted once reviewed.
 */
export function VerifyFlow({
  initial,
  coverUrl,
  firstName,
}: {
  initial: VerificationState
  coverUrl: string | null
  firstName: string | null
}) {
  const [state, setState] = useState<VerificationState>(initial)
  const [shot, setShot] = useState<Shot | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => () => (shot ? URL.revokeObjectURL(shot.url) : undefined), [shot])

  const start = async () => {
    setBusy(true)
    const { data, error } = await getSupabaseBrowser().rpc('start_verification')
    setBusy(false)
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    setState(data as unknown as VerificationState)
  }

  const send = async () => {
    if (!shot || state.status !== 'awaiting_photo') return
    setBusy(true)
    const form = new FormData()
    form.set('id', state.id)
    form.set('file', shot.blob, 'selfie.jpg')
    const res = await fetch('/api/verification', { method: 'POST', body: form }).catch(() => null)
    setBusy(false)
    const body = (await res?.json().catch(() => null)) as {
      error?: string
      message?: string
      submitted_at?: string
    } | null
    if (!res?.ok) {
      toast.error(body?.message ?? 'Upload failed. Try again.')
      if (body?.error === 'verification_expired' || body?.error === 'verification_not_open') {
        setShot(null)
        setState({ status: 'none' })
      }
      return
    }
    setShot(null)
    setState({ status: 'pending', submitted_at: body?.submitted_at ?? new Date().toISOString() })
  }

  return (
    <div className="relative mx-auto w-full max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-16 lg:pt-8">
      <div aria-hidden className="today-aura pointer-events-none absolute inset-x-0 -top-24 -z-10 h-80" />
      <Link
        href="/profile"
        className="text-muted-foreground hover:text-foreground -ml-1 inline-flex items-center gap-1 text-sm font-bold"
      >
        <ArrowLeft className="size-4" /> Profile
      </Link>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={state.status + (shot ? '-shot' : '')}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
        >
          {state.status === 'approved' ? (
            <Verified />
          ) : state.status === 'pending' ? (
            <InReview />
          ) : state.status === 'awaiting_photo' ? (
            shot ? (
              <ReviewShot
                shot={shot}
                busy={busy}
                onRetake={() => setShot(null)}
                onSend={() => void send()}
                coverUrl={coverUrl}
              />
            ) : (
              <PoseCamera
                pose={state.pose}
                expiresAt={state.expires_at}
                onShot={(blob) => setShot({ blob, url: URL.createObjectURL(blob) })}
                onExpired={() => {
                  toast('That pose timed out. Start again for a fresh one.')
                  setState({ status: 'none' })
                }}
              />
            )
          ) : (
            <Intro
              firstName={firstName}
              rejectedReason={state.status === 'rejected' ? (state.reason ?? 'It didn’t pass review') : null}
              busy={busy}
              onStart={() => void start()}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function Intro({
  firstName,
  rejectedReason,
  busy,
  onStart,
}: {
  firstName: string | null
  rejectedReason: string | null
  busy: boolean
  onStart: () => void
}) {
  return (
    <div className="mt-6">
      <motion.div
        initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={spring}
        className="from-azure/25 to-brand-500/20 ring-border flex size-20 items-center justify-center rounded-[1.75rem] bg-gradient-to-br ring-1"
      >
        <VerifiedBadge className="size-11" />
      </motion.div>
      <h1 className="font-display mt-5 text-[2.6rem] leading-[0.95] font-semibold tracking-tight sm:text-5xl">
        Show them it&rsquo;s <em className="text-brand-500 font-medium">really you</em>
      </h1>
      <p className="text-muted-foreground mt-3 text-[15px] text-pretty">
        {firstName ? `${firstName}, a` : 'A'} quick selfie check proves you match your photos. It takes about a minute.
      </p>

      {rejectedReason ? (
        <div className="border-destructive/40 bg-destructive/8 mt-6 rounded-2xl border p-4 text-sm">
          <p className="font-extrabold">Your last selfie didn&rsquo;t pass</p>
          <p className="text-muted-foreground mt-0.5">{rejectedReason}. Give it another go with a new pose.</p>
        </div>
      ) : null}

      <ul className="mt-7 grid gap-3">
        {[
          { icon: BadgeCheck, title: 'A Verified badge', body: 'On your profile, in Discover and in every chat.' },
          { icon: Eye, title: 'Seen by verified-only daters', body: 'Some people only want to meet verified members.' },
          { icon: TrendingUp, title: 'A lift in Discover', body: 'Verified profiles get a little extra visibility.' },
        ].map(({ icon: Icon, title, body }) => (
          <li key={title} className="border-border bg-card/70 flex gap-3 rounded-2xl border p-4 backdrop-blur">
            <Icon className="text-azure mt-0.5 size-5 shrink-0" />
            <span>
              <span className="block font-extrabold">{title}</span>
              <span className="text-muted-foreground text-sm">{body}</span>
            </span>
          </li>
        ))}
      </ul>

      <h2 className="text-muted-foreground mt-8 text-xs font-black tracking-[0.2em] uppercase">How it works</h2>
      <ol className="mt-3 grid gap-2 text-sm">
        {[
          'We show you a pose.',
          'You take a selfie copying it.',
          'A real person compares it with your photos, usually within a day.',
        ].map((step, i) => (
          <li key={step} className="flex items-center gap-3">
            <span className="bg-foreground text-background font-display flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      <Button size="lg" className="mt-8 w-full" disabled={busy} onClick={onStart}>
        <Camera /> {rejectedReason ? 'Try again' : 'Start verification'}
      </Button>
      <p className="text-muted-foreground mt-3 flex items-start gap-2 text-xs">
        <ShieldCheck className="mt-px size-4 shrink-0" />
        Only our review team sees your selfie, and it&rsquo;s deleted as soon as it&rsquo;s reviewed. This is a photo
        check, not an ID or background check.
      </p>
    </div>
  )
}

function useSecondsLeft(target: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000))
}

function PoseCamera({
  pose: poseId,
  expiresAt,
  onShot,
  onExpired,
}: {
  pose: string
  expiresAt: string
  onShot: (blob: Blob) => void
  onExpired: () => void
}) {
  const pose = poseFor(poseId)
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [camera, setCamera] = useState<'starting' | 'live' | 'unavailable'>('starting')
  const [count, setCount] = useState<number | null>(null)
  const [flash, setFlash] = useState(false)
  const secondsLeft = useSecondsLeft(expiresAt)
  const expiredRef = useRef(false)

  useEffect(() => {
    if (secondsLeft === 0 && !expiredRef.current) {
      expiredRef.current = true
      onExpired()
    }
  }, [secondsLeft, onExpired])

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false
    const run = async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      })
      if (cancelled) {
        s.getTracks().forEach((t) => t.stop())
        return
      }
      stream = s
      const video = videoRef.current
      if (video) {
        video.srcObject = s
        await video.play().catch(() => undefined)
      }
      setCamera('live')
    }
    run().catch(() => {
      if (!cancelled) setCamera('unavailable')
    })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const capture = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // Saved as seen in the mirrored preview, so the pose looks the same in review.
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0)
    setFlash(true)
    setTimeout(() => setFlash(false), 250)
    canvas.toBlob((blob) => blob && onShot(blob), 'image/jpeg', 0.92)
  }

  // A 3-second timer leaves both hands free for the pose.
  const shoot = () => {
    if (count !== null) return
    let n = 3
    setCount(n)
    const id = setInterval(() => {
      n -= 1
      if (n === 0) {
        clearInterval(id)
        setCount(null)
        capture()
      } else setCount(n)
    }, 800)
  }

  const mm = Math.floor(secondsLeft / 60)
  const ss = String(secondsLeft % 60).padStart(2, '0')

  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl leading-none font-semibold sm:text-4xl">Copy this pose</h1>
        <span className="text-muted-foreground text-xs font-bold tabular-nums" aria-live="off">
          {mm}:{ss} left
        </span>
      </div>

      <div className="bg-ink-950 relative mt-4 aspect-[3/4] overflow-hidden rounded-[2rem] text-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]">
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="Camera preview"
          className={cn('size-full -scale-x-100 object-cover transition-opacity', camera !== 'live' && 'opacity-0')}
        />
        {/* Face guide: an oval window, everything around it dimmed. */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-[14%] left-1/2 h-[58%] w-[64%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-white/70 shadow-[0_0_0_9999px_rgb(0_0_0/0.38)]"
        />

        <div className="absolute inset-x-3 top-3 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/45 p-3 backdrop-blur-md">
          <span className="text-4xl leading-none" aria-hidden>
            {pose.emoji}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-black tracking-wide uppercase">{pose.title}</span>
            <span className="block text-sm text-white/85">{pose.how}</span>
          </span>
        </div>

        {camera === 'starting' ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white/80">
            Starting camera…
          </p>
        ) : null}
        {camera === 'unavailable' ? (
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center">
            <Camera className="mx-auto size-10 text-white/70" />
            <p className="mt-3 font-bold">We can&rsquo;t open your camera here.</p>
            <p className="mt-1 text-sm text-white/70">Allow camera access, or take the selfie with your camera app.</p>
          </div>
        ) : null}

        <AnimatePresence>
          {count !== null ? (
            <motion.span
              key={count}
              initial={{ scale: 1.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="font-display absolute inset-0 flex items-center justify-center text-[9rem] leading-none font-semibold drop-shadow-lg"
              aria-live="assertive"
            >
              {count}
            </motion.span>
          ) : null}
        </AnimatePresence>
        <AnimatePresence>
          {flash ? (
            <motion.span
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white"
            />
          ) : null}
        </AnimatePresence>

        {camera === 'live' ? (
          <div className="absolute inset-x-0 bottom-5 flex justify-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={shoot}
              disabled={count !== null}
              aria-label="Take selfie"
              className="flex size-20 items-center justify-center rounded-full border-4 border-white/90 bg-white/15 backdrop-blur-sm"
            >
              <span className="size-[3.75rem] rounded-full bg-white" />
            </motion.button>
          </div>
        ) : null}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="user"
        className="sr-only"
        aria-label="Upload a selfie"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onShot(file)
        }}
      />
      {camera === 'unavailable' ? (
        <Button size="lg" className="mt-4 w-full" onClick={() => fileRef.current?.click()}>
          <Camera /> Take a selfie
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="text-muted-foreground hover:text-foreground mx-auto mt-4 block text-sm font-bold underline-offset-4 hover:underline"
        >
          Use your camera app instead
        </button>
      )}

      <ul className="text-muted-foreground mt-5 grid gap-1.5 text-sm">
        <li className="flex gap-2">
          <Sparkles className="text-brand-500 mt-0.5 size-4 shrink-0" /> Face the camera in good light, with your whole
          face in the oval.
        </li>
        <li className="flex gap-2">
          <Sparkles className="text-brand-500 mt-0.5 size-4 shrink-0" /> No sunglasses, masks or filters. Just you.
        </li>
      </ul>
    </div>
  )
}

function ReviewShot({
  shot,
  busy,
  coverUrl,
  onRetake,
  onSend,
}: {
  shot: Shot
  busy: boolean
  coverUrl: string | null
  onRetake: () => void
  onSend: () => void
}) {
  return (
    <div className="mt-4">
      <h1 className="font-display text-3xl leading-none font-semibold sm:text-4xl">Looking good?</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        Check that your face is clear and the pose matches. A moderator compares it with your profile photos.
      </p>
      <div className="relative mt-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={shot.url}
          alt="Your verification selfie"
          className="bg-ink-950 aspect-[3/4] w-full rounded-[2rem] object-cover shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]"
        />
        {coverUrl ? (
          <div className="ring-background absolute -right-2 -bottom-3 w-24 rotate-3 overflow-hidden rounded-2xl ring-4 sm:w-28">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverUrl} alt="Your cover photo" className="aspect-[4/5] w-full object-cover" />
          </div>
        ) : null}
      </div>
      <div className="mt-7 grid grid-cols-[auto_1fr] gap-3">
        <Button size="lg" variant="outline" onClick={onRetake} disabled={busy}>
          <RotateCcw /> Retake
        </Button>
        <Button size="lg" onClick={onSend} disabled={busy}>
          {busy ? 'Sending…' : 'Send for review'}
        </Button>
      </div>
      <p className="text-muted-foreground mt-3 flex items-start gap-2 text-xs">
        <ShieldCheck className="mt-px size-4 shrink-0" />
        Only our review team sees this selfie. It&rsquo;s never shown on your profile and is deleted once reviewed.
      </p>
    </div>
  )
}

function InReview() {
  return (
    <div className="mt-10 flex flex-col items-center text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={spring}
        className="bg-card ring-border flex size-20 items-center justify-center rounded-full ring-1"
      >
        <Clock className="text-azure size-9" />
      </motion.div>
      <h1 className="font-display mt-5 text-4xl leading-none font-semibold">We&rsquo;re checking it</h1>
      <p className="text-muted-foreground mt-3 max-w-sm text-pretty">
        A real person is comparing your selfie with your photos, usually within a day. We&rsquo;ll let you know as soon
        as it&rsquo;s done.
      </p>
      <Button asChild className="mt-7">
        <Link href="/discover">Back to Discover</Link>
      </Button>
    </div>
  )
}

function Verified() {
  return (
    <div className="mt-10 flex flex-col items-center text-center">
      <div className="relative">
        <motion.span
          aria-hidden
          initial={{ scale: 0.6, opacity: 0.7 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 1.4, repeat: 2, ease: 'easeOut' }}
          className="bg-azure/40 absolute inset-0 rounded-full"
        />
        <motion.div initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={spring}>
          <VerifiedBadge className="size-24" />
        </motion.div>
      </div>
      <h1 className="font-display mt-6 text-4xl leading-none font-semibold">You&rsquo;re verified</h1>
      <p className="text-muted-foreground mt-3 max-w-sm text-pretty">
        Your badge shows on your profile, in Discover and in your chats. Turn on <strong>Verified only</strong> in
        filters to see only verified people too.
      </p>
      <div className="mt-7 flex gap-3">
        <Button asChild variant="outline">
          <Link href="/profile">Your profile</Link>
        </Button>
        <Button asChild>
          <Link href="/discover">Start matching</Link>
        </Button>
      </div>
    </div>
  )
}
