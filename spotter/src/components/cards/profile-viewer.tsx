'use client'

import { Dialog as DialogPrimitive } from 'radix-ui'
import { motion } from 'motion/react'
import { Heart, X, Zap, ChevronDown } from 'lucide-react'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import { ProfileSlides, type LikeTarget } from './profile-slides'
import { SafetyMenu } from '@/components/safety/safety-menu'
import { actionsCopy } from '@/config/brand'

/** Full-screen profile: tap through photos and prompts, like any one of them, or report/block. */
export function ProfileViewer({
  card,
  viewer,
  interestLabels,
  styleLabels,
  open,
  onOpenChange,
  onPass,
  onLike,
  onSuperlike,
  onLikeItem,
  onRemoved,
  actions = true,
  footer,
}: {
  card: ProfileCard | null
  viewer: ViewerSummary
  interestLabels: Record<string, { label: string; emoji: string }>
  styleLabels: Record<string, { label: string; emoji: string }>
  open: boolean
  onOpenChange: (open: boolean) => void
  onPass?: () => void
  onLike?: () => void
  onSuperlike?: () => void
  onLikeItem?: (target: LikeTarget) => void
  onRemoved?: () => void
  actions?: boolean
  footer?: React.ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open && Boolean(card)} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/80 backdrop-blur-sm" />
        <DialogPrimitive.Content className="fixed inset-0 z-50 flex items-center justify-center outline-none sm:p-6">
          {card ? (
            <motion.div
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className="bg-iron-950 relative flex size-full flex-col overflow-hidden sm:h-[min(92dvh,860px)] sm:w-[min(100%,460px)] sm:rounded-[2rem]"
            >
              <DialogPrimitive.Title className="sr-only">
                {card.name}, {card.age}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">Profile of {card.name}</DialogPrimitive.Description>
              <div className="absolute inset-x-0 top-5 z-40 flex items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
                <DialogPrimitive.Close
                  aria-label="Close profile"
                  className="inline-flex size-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60"
                >
                  <ChevronDown className="size-6" />
                </DialogPrimitive.Close>
                {!card.is_self && onRemoved ? (
                  <SafetyMenu
                    userId={card.id}
                    name={card.name}
                    context={{ source: 'profile', matchId: card.match_id ?? undefined }}
                    onRemoved={() => {
                      onOpenChange(false)
                      onRemoved()
                    }}
                  />
                ) : null}
              </div>
              <div className="relative min-h-0 flex-1">
                <ProfileSlides
                  card={card}
                  viewer={viewer}
                  interestLabels={interestLabels}
                  styleLabels={styleLabels}
                  mode="full"
                  onLikeItem={actions ? onLikeItem : undefined}
                />
              </div>
              {actions && (onPass || onLike) ? (
                <div className="safe-bottom bg-iron-950 flex items-center justify-center gap-4 px-4 pt-3">
                  {onPass ? (
                    <ViewerButton label={actionsCopy.pass.label} onClick={onPass} className="bg-iron-800 text-white">
                      <X className="size-7" strokeWidth={3} />
                    </ViewerButton>
                  ) : null}
                  {onSuperlike ? (
                    <ViewerButton
                      label={actionsCopy.superlike.label}
                      onClick={onSuperlike}
                      className="bg-iron-800 text-plate-red size-14"
                    >
                      <Zap className="size-6 fill-current" />
                    </ViewerButton>
                  ) : null}
                  {onLike ? (
                    <ViewerButton
                      label={actionsCopy.like.label}
                      onClick={onLike}
                      className="bg-volt-400 text-iron-950 shadow-volt"
                    >
                      <Heart className="size-7 fill-current" />
                    </ViewerButton>
                  ) : null}
                </div>
              ) : null}
              {footer}
            </motion.div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function ViewerButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string
  onClick: () => void
  className: string
  children: React.ReactNode
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileTap={{ scale: 0.85 }}
      whileHover={{ scale: 1.06 }}
      className={`flex size-16 items-center justify-center rounded-full ${className}`}
    >
      {children}
    </motion.button>
  )
}
