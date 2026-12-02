'use client'

import { useState } from 'react'
import { Heart, Zap } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { publicPhotoUrl } from '@/lib/photos'
import type { LikeTarget } from '@/components/cards/profile-slides'
import { cn } from '@/lib/utils'

const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|io|co|me|app|ly|gg)\b|@[a-z0-9._%+-]+\.[a-z]{2,})/i

/** Like a specific photo or prompt, with an optional comment that opens the conversation if you match. */
export function LikeComposer({
  open,
  target,
  name,
  onClose,
  onSend,
  superlikesLeft,
}: {
  open: boolean
  target: LikeTarget | null
  name: string
  onClose: () => void
  onSend: (input: { comment: string; superlike: boolean }) => Promise<void>
  superlikesLeft: number
}) {
  const [comment, setComment] = useState('')
  const [superlike, setSuperlike] = useState(false)
  const [sending, setSending] = useState(false)
  const hasLink = LINK_RE.test(comment)

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
          setComment('')
          setSuperlike(false)
        }
      }}
    >
      <SheetContent>
        <SheetTitle>Spot {name}</SheetTitle>
        <SheetDescription>Comment on it. Likes with a comment get way more replies.</SheetDescription>
        {target ? (
          <div className="bg-muted mt-4 flex items-center gap-3 rounded-2xl p-3">
            {target.kind === 'photo' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={publicPhotoUrl(target.photo.thumb_path) ?? ''}
                alt=""
                className="h-20 w-16 shrink-0 rounded-xl object-cover"
                style={{ backgroundImage: `url(${target.photo.blur})`, backgroundSize: 'cover' }}
              />
            ) : (
              <div className="min-w-0">
                <p className="text-muted-foreground text-xs font-black tracking-wider uppercase">
                  {target.prompt.prompt}
                </p>
                <p className="font-display mt-1 line-clamp-3 text-2xl leading-tight font-black uppercase">
                  {target.prompt.answer}
                </p>
              </div>
            )}
            {target.kind === 'photo' ? (
              <p className="text-muted-foreground text-sm font-semibold">Liking this photo</p>
            ) : null}
          </div>
        ) : null}
        <Textarea
          autoFocus
          className="mt-4"
          maxLength={150}
          placeholder={target?.kind === 'prompt' ? 'Respond to their answer…' : 'Say something about it…'}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          aria-label="Comment"
        />
        <div className="text-muted-foreground mt-1 flex justify-between text-xs">
          <span className={cn(hasLink && 'text-destructive font-semibold')}>
            {hasLink
              ? 'Links and contact info unlock once they reply.'
              : 'Optional. Becomes your first message if you match.'}
          </span>
          <span className="tabular-nums">{comment.length}/150</span>
        </div>
        <button
          type="button"
          onClick={() => setSuperlike((s) => !s)}
          disabled={superlikesLeft <= 0 && !superlike}
          className={cn(
            'mt-4 flex w-full items-center justify-between rounded-2xl border-2 p-3 text-left transition disabled:opacity-40',
            superlike ? 'border-plate-red bg-plate-red/10' : 'border-border',
          )}
        >
          <span className="flex items-center gap-2 font-bold">
            <Zap className="fill-plate-red text-plate-red size-5" /> Make it a Max Out
          </span>
          <span className="text-muted-foreground text-xs font-semibold">{superlikesLeft} left today</span>
        </button>
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={hasLink}
          loading={sending}
          onClick={async () => {
            setSending(true)
            try {
              await onSend({ comment: comment.trim(), superlike })
              setComment('')
              setSuperlike(false)
            } finally {
              setSending(false)
            }
          }}
        >
          {superlike ? <Zap className="fill-current" /> : <Heart className="fill-current" />}
          {superlike ? 'Max Out' : 'Send like'}
        </Button>
      </SheetContent>
    </Sheet>
  )
}
