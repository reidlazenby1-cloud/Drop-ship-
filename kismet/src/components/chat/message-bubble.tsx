'use client'

import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, RotateCw } from 'lucide-react'
import { publicPhotoUrl } from '@/lib/photos'
import { cn } from '@/lib/utils'
import { REACTIONS, type ChatMessage } from './types'

export function MessageBubble({
  message,
  mine,
  grouped,
  reactions,
  myId,
  receipt,
  onReact,
  onRetry,
  onOpenImage,
}: {
  message: ChatMessage
  mine: boolean
  grouped: boolean
  reactions: Record<string, string> | undefined
  myId: string
  receipt: string | null
  onReact: (emoji: string | null) => void
  onRetry: () => void
  onOpenImage: (url: string) => void
}) {
  const [picker, setPicker] = useState(false)
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mineReaction = reactions?.[myId] ?? null
  const reactionList = Object.values(reactions ?? {})
  const counts = reactionList.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e]: (acc[e] ?? 0) + 1 }), {})

  const startPress = () => {
    if (message.pending) return
    pressTimer.current = setTimeout(() => setPicker(true), 420)
  }
  const endPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current)
  }

  return (
    <div className={cn('flex flex-col', mine ? 'items-end' : 'items-start', grouped ? 'mt-0.5' : 'mt-3')}>
      {message.context ? <ContextChip context={message.context} mine={mine} /> : null}
      <div className="relative max-w-[78%]">
        <AnimatePresence>
          {picker ? (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={cn(
                'border-border bg-popover absolute -top-14 z-20 flex gap-1 rounded-full border p-1.5 shadow-xl',
                mine ? 'right-0' : 'left-0',
              )}
              role="menu"
              aria-label="React"
            >
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  role="menuitem"
                  aria-label={`React ${emoji}`}
                  onClick={() => {
                    onReact(mineReaction === emoji ? null : emoji)
                    setPicker(false)
                  }}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full text-xl transition hover:scale-125',
                    mineReaction === emoji && 'bg-primary/30',
                  )}
                >
                  {emoji}
                </button>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>
        {picker ? (
          <button
            type="button"
            aria-label="Close reactions"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setPicker(false)}
          />
        ) : null}

        <motion.div
          initial={message.pending ? { opacity: 0, y: 8, scale: 0.96 } : false}
          animate={{ opacity: message.pending ? 0.75 : 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          onContextMenu={(e) => {
            e.preventDefault()
            if (!message.pending) setPicker(true)
          }}
          onDoubleClick={() => !message.pending && onReact(mineReaction === '❤️' ? null : '❤️')}
          className={cn(
            'overflow-hidden text-[15px] leading-snug [overflow-wrap:anywhere] select-text',
            message.kind === 'image' ? 'rounded-3xl' : 'rounded-3xl px-4 py-2.5',
            mine ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
            mine && grouped && 'rounded-tr-lg',
            !mine && grouped && 'rounded-tl-lg',
            message.failed && 'ring-destructive ring-2',
          )}
        >
          {message.kind === 'image' ? (
            message.imageUrl ? (
              <button type="button" onClick={() => onOpenImage(message.imageUrl!)} className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={message.imageUrl}
                  alt="Photo"
                  className="max-h-80 w-full object-cover"
                  style={{
                    aspectRatio:
                      message.image_width && message.image_height
                        ? `${message.image_width} / ${message.image_height}`
                        : '4 / 5',
                  }}
                />
              </button>
            ) : (
              <div className="skeleton aspect-[4/5] w-56" />
            )
          ) : (
            <p className="whitespace-pre-wrap">{message.body}</p>
          )}
        </motion.div>

        {reactionList.length ? (
          <button
            type="button"
            onClick={() => onReact(mineReaction ? null : reactionList[0]!)}
            className={cn(
              'border-background bg-popover absolute -bottom-3 flex items-center gap-0.5 rounded-full border-2 px-1.5 py-0.5 text-xs shadow',
              mine ? 'left-2' : 'right-2',
            )}
            aria-label="Reactions"
          >
            {Object.entries(counts).map(([emoji, n]) => (
              <span key={emoji}>
                {emoji}
                {n > 1 ? <span className="ml-0.5 font-bold">{n}</span> : null}
              </span>
            ))}
          </button>
        ) : null}
      </div>
      {message.failed ? (
        <button
          type="button"
          onClick={onRetry}
          className="text-destructive mt-1 inline-flex items-center gap-1 text-xs font-semibold"
        >
          <AlertCircle className="size-3.5" /> Not sent. <RotateCw className="size-3.5" /> Retry
        </button>
      ) : receipt ? (
        <span className={cn('text-muted-foreground mt-1 text-[11px] font-semibold', reactionList.length && 'mt-4')}>
          {receipt}
        </span>
      ) : reactionList.length ? (
        <span className="h-3" />
      ) : null}
    </div>
  )
}

function ContextChip({ context, mine }: { context: NonNullable<ChatMessage['context']>; mine: boolean }) {
  return (
    <div
      className={cn(
        'border-border bg-card mb-1 flex max-w-[78%] items-center gap-2 rounded-2xl border p-2 text-xs',
        mine ? 'self-end' : 'self-start',
      )}
    >
      {context.kind === 'photo' ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={publicPhotoUrl(context.thumb_path) ?? ''} alt="" className="h-12 w-10 rounded-lg object-cover" />
          <span className="text-muted-foreground font-semibold">
            {mine ? 'You liked their photo' : 'Liked your photo'}
          </span>
        </>
      ) : (
        <span className="min-w-0">
          <span className="text-muted-foreground block font-bold tracking-wide uppercase">{context.prompt}</span>
          <span className="line-clamp-2 font-semibold">{context.answer}</span>
        </span>
      )}
    </div>
  )
}
