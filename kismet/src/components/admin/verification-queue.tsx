'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { RelativeTime } from '@/components/ui/relative-time'
import { reviewVerificationAction } from '@/app/admin/actions'
import { poseFor, VERIFICATION_REJECT_REASONS } from '@/lib/verification'
import { cn } from '@/lib/utils'

export type QueueVerification = {
  id: string
  user_id: string
  display_name: string | null
  age: number | null
  city: string | null
  pose: string
  selfie_url: string | null
  submitted_at: string
  previous_rejections: number
  open_reports: number
  photos: { url: string | null; status: string }[]
}

/** Side-by-side review: the selfie and the pose asked for, next to every profile photo. A approves, R rejects. */
export function VerificationQueue({ initial }: { initial: QueueVerification[] }) {
  const [items, setItems] = useState(initial)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const decide = (id: string, approve: boolean, reason?: string) =>
    start(async () => {
      const result = await reviewVerificationAction(id, approve, reason)
      if (!result.ok) toast.error(result.error)
      else {
        setRejecting(null)
        setItems((list) => list.filter((v) => v.id !== id))
      }
    })

  if (items.length === 0) {
    return (
      <div className="border-border text-muted-foreground mt-8 rounded-3xl border-2 border-dashed p-10 text-center">
        No selfies waiting.
      </div>
    )
  }

  return (
    <>
      <p className="text-muted-foreground mt-6 text-sm">
        {items.length} waiting · focus a row and press A to approve, R to reject
      </p>
      <ul className="mt-4 grid gap-4">
        {items.map((v) => {
          const pose = poseFor(v.pose)
          return (
            <li
              key={v.id}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return
                if (e.key === 'a' || e.key === 'A') decide(v.id, true)
                if (e.key === 'r' || e.key === 'R') setRejecting(v.id)
              }}
              className={cn(
                'bg-card focus-visible:ring-ring grid gap-4 rounded-3xl border p-4 outline-none focus-visible:ring-4 md:grid-cols-[15rem_1fr]',
                v.open_reports ? 'border-destructive' : 'border-border',
              )}
            >
              <div>
                <div className="bg-muted relative aspect-[3/4] overflow-hidden rounded-2xl">
                  {v.selfie_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={v.selfie_url}
                      alt={`Verification selfie from ${v.display_name ?? 'member'}`}
                      className="size-full object-cover"
                    />
                  ) : null}
                  <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-black text-white uppercase">
                    Selfie
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm font-bold">
                  <span className="text-2xl leading-none" aria-hidden>
                    {pose.emoji}
                  </span>
                  Asked for: {pose.title}
                </p>
              </div>

              <div className="flex min-w-0 flex-col">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={`/admin/users/${v.user_id}`}
                    className="font-display text-2xl font-semibold hover:underline"
                  >
                    {v.display_name ?? 'Member'} <span className="text-muted-foreground">{v.age ?? ''}</span>
                  </Link>
                  <span className="text-muted-foreground text-xs">
                    {v.city ?? 'No city'} · sent <RelativeTime date={v.submitted_at} suffix=" ago" />
                    {v.previous_rejections ? ` · ${v.previous_rejections} earlier rejections` : ''}
                    {v.open_reports ? (
                      <span className="text-destructive font-bold"> · {v.open_reports} open reports</span>
                    ) : null}
                  </span>
                </div>

                <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {v.photos.map((p, i) => (
                    <li key={i} className="bg-muted relative aspect-[4/5] overflow-hidden rounded-xl">
                      {p.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.url} alt={`Profile photo ${i + 1}`} className="size-full object-cover" />
                      ) : null}
                      {p.status !== 'approved' ? (
                        <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-1.5 text-[9px] font-black text-white uppercase">
                          {p.status}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-4">
                  {rejecting === v.id ? (
                    <div className="grid gap-1 sm:grid-cols-2">
                      {VERIFICATION_REJECT_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          disabled={pending}
                          onClick={() => decide(v.id, false, reason)}
                          className="hover:bg-destructive/10 rounded-lg px-2 py-1.5 text-left text-sm font-semibold"
                        >
                          {reason}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setRejecting(null)}
                        className="text-muted-foreground px-2 py-1 text-left text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Button disabled={pending} onClick={() => decide(v.id, true)} aria-label="Approve verification">
                        <Check /> Same person, pose matches
                      </Button>
                      <Button
                        variant="outline"
                        disabled={pending}
                        onClick={() => setRejecting(v.id)}
                        aria-label="Reject verification"
                      >
                        <X /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
