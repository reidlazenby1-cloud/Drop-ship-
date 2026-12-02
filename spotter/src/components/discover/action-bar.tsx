'use client'

import { motion } from 'motion/react'
import { Heart, RotateCcw, X, Zap, Rocket } from 'lucide-react'
import { actionsCopy } from '@/config/brand'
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
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.82 }}
      transition={{ type: 'spring', stiffness: 600, damping: 20 }}
      className={cn(
        'flex items-center justify-center rounded-full border shadow-lg transition-colors disabled:opacity-35',
        size === 'lg' && 'size-[4.25rem] [&_svg]:size-8',
        size === 'md' && 'size-14 [&_svg]:size-6',
        size === 'sm' && 'size-11 [&_svg]:size-5',
        className,
      )}
    >
      {children}
    </motion.button>
  )
}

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
    <div className="flex items-center justify-center gap-3 sm:gap-4">
      <RoundButton
        label="Rewind last swipe"
        size="sm"
        onClick={onRewind}
        className="border-border bg-card text-plate-yellow"
      >
        <RotateCcw strokeWidth={2.6} />
      </RoundButton>
      <RoundButton
        label={actionsCopy.pass.label}
        size="lg"
        onClick={onPass}
        disabled={disabled}
        className="border-border bg-card text-foreground"
      >
        <X strokeWidth={3} />
      </RoundButton>
      <RoundButton
        label={actionsCopy.superlike.label}
        size="md"
        onClick={onSuperlike}
        disabled={disabled}
        className="border-plate-red/40 bg-card text-plate-red"
      >
        <Zap strokeWidth={2.6} className="fill-current" />
      </RoundButton>
      <RoundButton
        label={actionsCopy.like.label}
        size="lg"
        onClick={onLike}
        disabled={disabled}
        className="bg-primary text-primary-foreground shadow-volt border-transparent"
      >
        <Heart strokeWidth={2.6} className="fill-current" />
      </RoundButton>
      <RoundButton
        label={boostActive ? 'Boost active' : 'Boost'}
        size="sm"
        onClick={onBoost}
        className={cn(
          'border-border bg-card text-plate-purple',
          boostActive && 'animate-pulse-volt border-plate-purple',
        )}
      >
        <Rocket strokeWidth={2.4} />
      </RoundButton>
    </div>
  )
}
