'use client'

import { useState, useTransition } from 'react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { RelativeTime } from '@/components/ui/relative-time'
import { bulkApproveAction, reviewPhotoAction } from '@/app/admin/actions'
import { cn } from '@/lib/utils'

export type QueuePhoto = {
  id: string
  user_id: string
  url: string | null
  display_name: string | null
  age: number | null
  created_at: string
  position: number
  open_reports: number
  is_demo: boolean
}

const REJECT_REASONS = [
  'Not a clear photo of you',
  'Nudity or sexual content',
  'Includes a minor',
  'Text, links or contact info',
  'Someone else’s photo',
  'Violence, weapons or drugs',
]

/** Fast moderation: click or use keys. A = approve, R = reject (focused tile). */
export function PhotoQueue({ initial }: { initial: QueuePhoto[] }) {
  const [photos, setPhotos] = useState(initial)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const done = (id: string) => setPhotos((list) => list.filter((p) => p.id !== id))

  const approve = (id: string) =>
    start(async () => {
      const result = await reviewPhotoAction(id, true)
      if (!result.ok) toast.error(result.error)
      else done(id)
    })

  const reject = (id: string, reason: string) =>
    start(async () => {
      const result = await reviewPhotoAction(id, false, reason)
      if (!result.ok) toast.error(result.error)
      else {
        setRejecting(null)
        done(id)
      }
    })

  if (photos.length === 0) {
    return (
      <div className="border-border text-muted-foreground mt-8 rounded-3xl border-2 border-dashed p-10 text-center">
        All photos reviewed.
      </div>
    )
  }

  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {photos.length} waiting · focus a photo and press A to approve, R to reject
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(`Approve all ${photos.length} photos on screen?`)) return
            start(async () => {
              const result = await bulkApproveAction(photos.map((p) => p.id))
              if (!result.ok) toast.error(result.error)
              else {
                toast.success('Approved.')
                setPhotos([])
              }
            })
          }}
        >
          Approve all on screen
        </Button>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((photo) => (
          <li
            key={photo.id}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'a' || e.key === 'A') approve(photo.id)
              if (e.key === 'r' || e.key === 'R') setRejecting(photo.id)
            }}
            className={cn(
              'bg-card focus-visible:ring-ring overflow-hidden rounded-3xl border outline-none focus-visible:ring-4',
              photo.open_reports ? 'border-destructive' : 'border-border',
            )}
          >
            <div className="bg-muted relative aspect-[4/5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo.url ? (
                <img
                  src={photo.url}
                  alt={`Pending photo from ${photo.display_name ?? 'member'}`}
                  className="size-full object-cover"
                />
              ) : null}
              {photo.position === 0 ? (
                <span className="bg-primary text-primary-foreground absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-black uppercase">
                  Cover
                </span>
              ) : null}
            </div>
            <div className="p-3">
              <p className="truncate text-sm font-bold">
                {photo.display_name ?? 'New member'} {photo.age ?? ''}
                {photo.is_demo ? <span className="text-muted-foreground ml-1 text-xs">(demo)</span> : null}
              </p>
              <p className="text-muted-foreground text-xs">
                <RelativeTime date={photo.created_at} suffix=" ago" />
                {photo.open_reports ? ` · ${photo.open_reports} open reports` : ''}
              </p>
              {rejecting === photo.id ? (
                <div className="mt-2 grid gap-1">
                  {REJECT_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      disabled={pending}
                      onClick={() => reject(photo.id, reason)}
                      className="hover:bg-destructive/10 rounded-lg px-2 py-1.5 text-left text-xs font-semibold"
                    >
                      {reason}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setRejecting(null)}
                    className="text-muted-foreground px-2 py-1 text-left text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button size="sm" disabled={pending} onClick={() => approve(photo.id)} aria-label="Approve photo">
                    <Check /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => setRejecting(photo.id)}
                    aria-label="Reject photo"
                  >
                    <X /> Reject
                  </Button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
