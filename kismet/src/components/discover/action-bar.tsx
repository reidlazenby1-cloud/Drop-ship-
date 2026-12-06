'use client'

import { motion } from 'motion/react'
import { Heart, RotateCcw, X, Star, Rocket } from 'lucide-react'
import { actionsCopy } from '@/config/brand'
import { haptic, springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

function RoundButton({
  label,
  onClick,
  disabled,
  size,
  className,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  size: 'sm' | 'lg' | 'md'
  className?: string
  children: React.ReactNode
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.06, y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.84 }}
      transition={springs.press}
      className={cn(
        'focus-visible:ring-brand-400/50 relative flex items-center justify-center rounded-full transition-[opacity,box-shadow] outline-none focus-visible:ring-4 disabled:opacity-35',
        size === 'lg' && 'size-16 [&_svg]:size-7',
        size === 'md' && 'size-[3.25rem] [&_svg]:size-6',
        size === 'sm' && 'size-11 [&_svg]:size-5',
        className,
      )}
    >
      {children}
    </motion.button>
  )
}

/**
 * The swipe controls on a frosted glass rail. Pass and like are the big targets on either side of the
 * star; rewind and boost are the quiet utilities at the ends.
 */
export function ActionBar({
  onPass,
  onLike,
  onSuperlike,
  onRewind,
  onBoost,
  disabled,
  boostActive,
}: {
  onPass: () => void
  onLike: () => void
  onSuperlike: () => void
  onRewind: () => void
  onBoost: () => void
  disabled?: boolean
  boostActive?: boolean
}) {
  return (
    <div className="flex justify-center">
      <div className="glass flex items-center gap-2 rounded-full p-1.5 sm:gap-3 sm:p-2">
        <RoundButton
          label="Rewind last swipe"
          size="sm"
          onClick={onRewind}
          className="text-muted-foreground hover:text-foreground"
        >
          <RotateCcw strokeWidth={2.6} />
        </RoundButton>
        <RoundButton
          label={actionsCopy.pass.label}
          size="lg"
          onClick={onPass}
          disabled={disabled}
          className="bg-card text-foreground shadow-[inset_0_0_0_1.5px_var(--border),0_6px_16px_-8px_rgb(0_0_0/0.35)]"
        >
          <X strokeWidth={3} />
        </RoundButton>
        <RoundButton
          label={actionsCopy.superlike.label}
          size="md"
          onClick={() => {
            haptic([8, 40, 8])
            onSuperlike()
          }}
          disabled={disabled}
          className="from-gold/25 to-gold/5 text-gold bg-gradient-to-b shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--color-gold)_55%,transparent)]"
        >
          <Star strokeWidth={2.6} className="fill-current" />
        </RoundButton>
        <RoundButton
          label={actionsCopy.like.label}
          size="lg"
          onClick={() => {
            haptic(12)
            onLike()
          }}
          disabled={disabled}
          className="from-brand-500 to-brand-700 bg-gradient-to-b text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_10px_28px_-8px_rgb(225_29_82/0.7)]"
        >
          <Heart strokeWidth={2.6} className="fill-current" />
        </RoundButton>
        <RoundButton
          label={boostActive ? 'Boost active' : 'Boost'}
          size="sm"
          onClick={onBoost}
          className={cn(
            'text-iris',
            boostActive && 'animate-pulse-glow bg-iris/15 shadow-[inset_0_0_0_1.5px_var(--color-iris)]',
          )}
        >
          <Rocket strokeWidth={2.4} />
        </RoundButton>
      </div>
    </div>
  )
}
