'use client'

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
  type PanInfo,
} from 'motion/react'
import { actionsCopy } from '@/config/brand'
import type { ProfileCard } from '@/lib/types'
import { cn } from '@/lib/utils'

export type SwipeAction = 'pass' | 'like' | 'superlike'

export type SwipeDeckHandle = { swipe: (action: SwipeAction) => void }

const X_THRESHOLD = 110
const UP_THRESHOLD = -120
const VELOCITY = 650

/**
 * Card stack with real drag physics: throw right to like, left to pass, up to star (super like). Release short of the threshold and the card springs home.
 */
export function SwipeDeck({
  cards,
  onSwiped,
  renderCard,
  disabled,
  getKey,
  ref,
}: {
  cards: ProfileCard[]
  onSwiped: (card: ProfileCard, action: SwipeAction) => void
  renderCard: (card: ProfileCard, isTop: boolean) => React.ReactNode
  disabled?: boolean
  getKey?: (card: ProfileCard) => string
  ref?: Ref<SwipeDeckHandle>
}) {
  const progress = useMotionValue(0)
  // One handle per mounted card. A card that is flying away stays mounted briefly, so a single shared
  // ref would be nulled when it unmounts; looking up the current top card by key avoids that.
  const handles = useRef(new Map<string, SwipeDeckHandle>())
  const keyOf = (card: ProfileCard) => (getKey ? getKey(card) : card.id)
  const swipeTop = (action: SwipeAction) => {
    const top = cards[0]
    if (top) handles.current.get(keyOf(top))?.swipe(action)
  }
  const swipeTopRef = useRef(swipeTop)
  useEffect(() => {
    swipeTopRef.current = swipeTop
  })

  useImperativeHandle(ref, () => ({
    swipe: (action) => swipeTopRef.current(action),
  }))

  const topId = cards[0]?.id
  useEffect(() => {
    progress.set(0)
  }, [topId, progress])

  useEffect(() => {
    if (disabled) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowRight') swipeTopRef.current('like')
      else if (e.key === 'ArrowLeft') swipeTopRef.current('pass')
      else if (e.key === 'ArrowUp') {
        e.preventDefault()
        swipeTopRef.current('superlike')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [disabled])

  const visible = cards.slice(0, 3)
  return (
    <div className="relative size-full">
      <AnimatePresence initial={false}>
        {visible
          .map((card, i) => (
            <SwipeCard
              key={keyOf(card)}
              ref={(handle: SwipeDeckHandle | null) => {
                const key = keyOf(card)
                if (handle) handles.current.set(key, handle)
                return () => {
                  if (handles.current.get(key) === handle) handles.current.delete(key)
                }
              }}
              card={card}
              depth={i}
              progress={progress}
              disabled={disabled || i !== 0}
              onCommit={(action) => onSwiped(card, action)}
            >
              {renderCard(card, i === 0)}
            </SwipeCard>
          ))
          .reverse()}
      </AnimatePresence>
    </div>
  )
}

function SwipeCard({
  card,
  depth,
  progress,
  disabled,
  onCommit,
  children,
  ref,
}: {
  card: ProfileCard
  depth: number
  progress: MotionValue<number>
  disabled?: boolean
  onCommit: (action: SwipeAction) => void
  children: React.ReactNode
  ref?: Ref<SwipeDeckHandle>
}) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-320, 0, 320], [-14, 0, 14])
  const likeOpacity = useTransform(x, [24, X_THRESHOLD], [0, 1])
  const passOpacity = useTransform(x, [-X_THRESHOLD, -24], [1, 0])
  const superOpacity = useTransform(y, [UP_THRESHOLD, -36], [1, 0])
  const behindScale = useTransform(progress, [0, 1], [depth === 1 ? 0.94 : 0.88, depth === 1 ? 1 : 0.94])
  const behindY = useTransform(progress, [0, 1], [depth === 1 ? 14 : 28, depth === 1 ? 0 : 14])
  const dragged = useRef(false)
  const committing = useRef(false)
  const [exiting, setExiting] = useState(false)

  // Only the live top card drives the stack below it; a card flying away must not.
  useMotionValueEvent(x, 'change', (v) => {
    if (depth === 0 && !committing.current)
      progress.set(Math.min(1, Math.max(Math.abs(v) / 220, Math.abs(Math.min(0, y.get())) / 240)))
  })
  useMotionValueEvent(y, 'change', (v) => {
    if (depth === 0 && !committing.current)
      progress.set(Math.min(1, Math.max(Math.abs(x.get()) / 220, Math.abs(Math.min(0, v)) / 240)))
  })

  /** Throws the card off-screen. The swipe commits immediately; the card finishes flying while exiting. */
  const fly = (action: SwipeAction, velocity = { x: 0, y: 0 }) => {
    if (committing.current) return
    committing.current = true
    setExiting(true)
    progress.set(0)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator)
      navigator.vibrate?.(action === 'superlike' ? [12, 30, 12] : 10)
    const width = typeof window !== 'undefined' ? window.innerWidth : 800
    const height = typeof window !== 'undefined' ? window.innerHeight : 900
    const spring = { type: 'spring' as const, stiffness: 200, damping: 28, restDelta: 4 }
    if (action === 'superlike') {
      animate(y, -height * 1.2, { ...spring, velocity: velocity.y })
      animate(x, x.get() * 0.5, spring)
    } else {
      const dir = action === 'like' ? 1 : -1
      animate(x, dir * width * 1.25, { ...spring, velocity: velocity.x })
      animate(y, y.get() + velocity.y * 0.08, spring)
    }
    onCommit(action)
  }

  useImperativeHandle(ref, () => ({ swipe: (action) => fly(action) }))

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info
    if ((offset.y < UP_THRESHOLD || velocity.y < -VELOCITY) && Math.abs(offset.x) < X_THRESHOLD) {
      fly('superlike', velocity)
    } else if (offset.x > X_THRESHOLD || velocity.x > VELOCITY) {
      fly('like', velocity)
    } else if (offset.x < -X_THRESHOLD || velocity.x < -VELOCITY) {
      fly('pass', velocity)
    } else {
      animate(x, 0, { type: 'spring', stiffness: 500, damping: 32 })
      animate(y, 0, { type: 'spring', stiffness: 500, damping: 32 })
    }
  }

  const isTop = depth === 0 && !exiting
  return (
    <motion.div
      data-card-id={card.id}
      data-state={exiting ? 'exiting' : isTop ? 'top' : 'behind'}
      className={cn(
        'absolute inset-0 overflow-hidden rounded-[2rem] shadow-[0_20px_60px_-20px_rgb(0_0_0/0.6)] will-change-transform',
        isTop ? 'cursor-grab touch-none active:cursor-grabbing' : 'pointer-events-none',
      )}
      style={isTop || exiting ? { x, y, rotate, zIndex: exiting ? 50 : undefined } : { scale: behindScale, y: behindY }}
      exit={{ opacity: 0, transition: { duration: 0.32, ease: 'easeIn' } }}
      dragMomentum={false}
      dragElastic={1}
      onDragStart={() => {
        dragged.current = true
      }}
      onPointerDown={() => {
        dragged.current = false
      }}
      onClickCapture={(e) => {
        if (dragged.current) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}
      onDragEnd={onDragEnd}
      aria-hidden={!isTop}
      role={isTop ? 'group' : undefined}
      aria-label={isTop ? `${card.name}, ${card.age}` : undefined}
      drag={!disabled && !exiting}
    >
      {children}
      {isTop ? (
        <>
          <Stamp opacity={likeOpacity} className="border-brand-400 text-brand-300 top-14 left-6 -rotate-12">
            {actionsCopy.like.label}
          </Stamp>
          <Stamp opacity={passOpacity} className="top-14 right-6 rotate-12 border-white text-white">
            {actionsCopy.pass.label}
          </Stamp>
          <Stamp opacity={superOpacity} className="border-gold text-gold bottom-40 left-1/2 -translate-x-1/2">
            {actionsCopy.superlike.label}
          </Stamp>
        </>
      ) : null}
    </motion.div>
  )
}

function Stamp({
  opacity,
  className,
  children,
}: {
  opacity: MotionValue<number>
  className: string
  children: React.ReactNode
}) {
  return (
    <motion.span
      aria-hidden
      style={{ opacity }}
      className={cn(
        'font-display pointer-events-none absolute z-40 rounded-xl border-4 bg-black/20 px-4 py-1 text-5xl font-semibold tracking-wide uppercase backdrop-blur-[2px]',
        className,
      )}
    >
      {children}
    </motion.span>
  )
}
