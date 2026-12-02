'use client'

import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

/** Circular compatibility score. Volt arc on a dark plate, like a loaded bar seen end-on. */
export function ScoreRing({
  value,
  label,
  size = 'md',
  className,
}: {
  value: number
  label?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const dims = size === 'lg' ? 88 : size === 'sm' ? 44 : 64
  const stroke = size === 'lg' ? 8 : size === 'sm' ? 4 : 6
  const r = (dims - stroke) / 2
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cn('relative flex items-center justify-center rounded-full bg-black/55 backdrop-blur', className)}
      style={{ width: dims, height: dims }}
      role="img"
      aria-label={`${clamped}% ${label ?? 'match'}`}
    >
      <svg width={dims} height={dims} className="absolute inset-0 -rotate-90">
        <circle cx={dims / 2} cy={dims / 2} r={r} stroke="rgb(255 255 255 / 0.15)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={dims / 2}
          cy={dims / 2}
          r={r}
          stroke="#D4FF3A"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - clamped / 100) }}
          transition={{ type: 'spring', stiffness: 60, damping: 16 }}
        />
      </svg>
      <span className="relative flex flex-col items-center leading-none text-white">
        <span
          className={cn(
            'font-display font-black tabular-nums',
            size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-base' : 'text-2xl',
          )}
        >
          {clamped}
        </span>
        {label && size !== 'sm' ? (
          <span className="text-volt-400 mt-0.5 text-[9px] font-black tracking-widest uppercase">{label}</span>
        ) : null}
      </span>
    </div>
  )
}
