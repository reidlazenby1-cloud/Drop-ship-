'use client'

import { useEffect, useId } from 'react'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: { r: 14, pad: 5, number: 'text-[13px]' },
  md: { r: 21, pad: 7, number: 'text-xl' },
  lg: { r: 31, pad: 9, number: 'text-[1.75rem]' },
} as const

/**
 * How far apart the two circles sit (center to center): a sliver of overlap when you differ, a wide shared
 * middle when you're on the same page, but always clearly two circles.
 */
export const ORB_FAR = 1.3
export const ORB_NEAR = 0.75
export function orbSeparation(value: number, r: number) {
  const v = Math.max(0, Math.min(100, value)) / 100
  return Math.min(ORB_FAR * r, Math.max(ORB_NEAR * r, 2 * r * (1 - 0.65 * v)))
}

/**
 * The Same Page score as the logo's two circles. They slide together as the score rises and the shared
 * middle glows rose (brighter for rare matches), with the number sitting in the overlap. Same
 * footprint at every score, so cards never shift.
 */
export function SamePageOrb({
  value,
  label,
  size = 'md',
  className,
}: {
  value: number
  label?: string
  size?: keyof typeof SIZES
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const clamped = Math.round(Math.max(0, Math.min(100, value)))
  const { r, pad, number } = SIZES[size]
  const far = ORB_FAR * r
  const target = orbSeparation(clamped, r)
  const width = 2 * r + far + pad * 2
  const height = 2 * r + pad * 2
  const mid = width / 2
  const cy = height / 2

  // Start from the same values the server renders; the effect jumps to the final state for reduced motion.
  const sep = useSpring(far, springs.fill)
  const count = useSpring(0, springs.fill)
  useEffect(() => {
    if (reduce) {
      sep.jump(target)
      count.jump(clamped)
    } else {
      sep.set(target)
      count.set(clamped)
    }
  }, [reduce, target, clamped, sep, count])
  const left = useTransform(sep, (d) => mid - d / 2)
  const right = useTransform(sep, (d) => mid + d / 2)
  const shown = useTransform(count, (n) => Math.round(n))
  const rare = clamped >= 85

  return (
    <div
      role="img"
      aria-label={`${clamped}% ${label ?? 'match'}`}
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-full bg-black/55 ring-1 ring-white/10 backdrop-blur',
        className,
      )}
      style={{ width, height }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="absolute inset-0" aria-hidden>
        <defs>
          <clipPath id={`${id}-clip`}>
            <motion.circle cx={left} cy={cy} r={r} />
          </clipPath>
          <radialGradient id={`${id}-lens`} cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="var(--color-brand-300)" />
            <stop offset="55%" stopColor="var(--color-brand-500)" />
            <stop offset="100%" stopColor="var(--color-brand-700)" />
          </radialGradient>
          <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={size === 'sm' ? 2 : 3.5} />
          </filter>
        </defs>
        <motion.circle
          cx={left}
          cy={cy}
          r={r}
          fill="rgb(255 255 255 / 0.06)"
          stroke="rgb(255 255 255 / 0.4)"
          strokeWidth={1.5}
        />
        <motion.circle
          cx={right}
          cy={cy}
          r={r}
          fill="rgb(244 63 104 / 0.1)"
          stroke="var(--color-brand-400)"
          strokeOpacity={0.75}
          strokeWidth={1.5}
        />
        <g clipPath={`url(#${id}-clip)`}>
          <motion.circle
            cx={right}
            cy={cy}
            r={r}
            fill={rare ? 'var(--color-brand-300)' : 'var(--color-brand-500)'}
            opacity={rare ? 1 : 0.75}
            filter={`url(#${id}-glow)`}
          />
          <motion.circle
            cx={right}
            cy={cy}
            r={r}
            fill={`url(#${id}-lens)`}
            stroke="rgb(255 255 255 / 0.7)"
            strokeWidth={1.5}
          />
        </g>
      </svg>
      <span className="relative flex flex-col items-center leading-none text-white drop-shadow-[0_1px_2px_rgb(0_0_0/0.45)]">
        <motion.span className={cn('font-display font-semibold tabular-nums', number)}>{shown}</motion.span>
        {label && size === 'lg' ? (
          <span className="mt-0.5 text-[9px] font-extrabold tracking-widest text-white/85 uppercase">{label}</span>
        ) : null}
      </span>
    </div>
  )
}
