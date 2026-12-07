'use client'

import { useEffect, useId } from 'react'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { springs } from '@/lib/motion'
import { vennSeparation } from '@/components/marketing/same-page-math'
import { cn } from '@/lib/utils'

type Person = { name: string; initial: string; tint: string }

const SIZES = {
  /** The hero and city pages: two people, their initials and the score in the overlap. */
  lg: { w: 440, h: 250, r: 104, avatar: 27, number: 64 },
  /** Inline next to a result: just the circles. */
  sm: { w: 92, h: 52, r: 22, avatar: 0, number: 0 },
} as const

/** The two colors of a showcase avatar gradient ("linear-gradient(135deg, #a, #b)"), for an SVG gradient. */
function tintStops(tint: string) {
  const [from = '#fb7190', to = from] = tint.match(/#[0-9a-f]{3,8}/gi) ?? []
  return [from, to] as const
}

/**
 * The Same Page score drawn as the logo's two circles, large. The circles start just apart and slide together
 * as `value` rises, the shared middle fills with rose and glows brighter for rare matches, and the number sits
 * in the overlap. Pure SVG with a fixed viewBox, so nothing around it moves while it animates; with reduced
 * motion it jumps straight to the value.
 */
export function SamePageVenn({
  value,
  people,
  size = 'lg',
  label,
  className,
}: {
  value: number
  people?: readonly [Person, Person]
  size?: keyof typeof SIZES
  /** Accessible description; omit when the score is described in nearby text. */
  label?: string
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const { w, h, r, avatar, number } = SIZES[size]
  const mid = w / 2
  const cy = size === 'lg' ? h / 2 - 4 : h / 2
  const target = Math.max(0, Math.min(100, value))

  const v = useSpring(target, springs.fill)
  useEffect(() => {
    if (reduce) v.jump(target)
    else v.set(target)
  }, [reduce, target, v])

  const sep = useTransform(v, (x) => vennSeparation(x, r))
  const left = useTransform(sep, (d) => mid - d / 2)
  const right = useTransform(sep, (d) => mid + d / 2)
  const leftAvatar = useTransform(left, (x) => x - r * 0.5)
  const rightAvatar = useTransform(right, (x) => x + r * 0.5)
  const lensOpacity = useTransform(v, (x) => 0.45 + (0.55 * x) / 100)
  const glowOpacity = useTransform(v, (x) => Math.max(0, Math.min(1, (x - 25) / 70)))
  const shown = useTransform(v, (x) => String(Math.round(x)))
  const [a, b] = people ?? []

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn('block h-auto w-full overflow-visible', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <motion.circle cx={left} cy={cy} r={r} />
        </clipPath>
        <radialGradient id={`${id}-lens`} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor="var(--color-brand-300)" />
          <stop offset="50%" stopColor="var(--color-brand-500)" />
          <stop offset="100%" stopColor="var(--color-brand-800)" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation={size === 'lg' ? 18 : 4} />
        </filter>
        {a && b
          ? [a, b].map((p, i) => {
              const [from, to] = tintStops(p.tint)
              return (
                <linearGradient key={p.name} id={`${id}-tint-${i}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={from} />
                  <stop offset="100%" stopColor={to} />
                </linearGradient>
              )
            })
          : null}
      </defs>

      {/* A soft bloom of the overlap behind everything; it only wakes up once there's real overlap. */}
      <motion.g filter={`url(#${id}-glow)`} style={{ opacity: glowOpacity }}>
        <g clipPath={`url(#${id}-clip)`}>
          <motion.circle cx={right} cy={cy} r={r} fill="var(--color-brand-500)" />
        </g>
      </motion.g>

      <motion.circle
        cx={left}
        cy={cy}
        r={r}
        fill="currentColor"
        fillOpacity={0.045}
        stroke="currentColor"
        strokeOpacity={0.38}
        strokeWidth={size === 'lg' ? 2 : 1.5}
      />
      <motion.circle
        cx={right}
        cy={cy}
        r={r}
        fill="var(--color-brand-500)"
        fillOpacity={0.09}
        stroke="var(--color-brand-400)"
        strokeOpacity={0.8}
        strokeWidth={size === 'lg' ? 2 : 1.5}
      />
      <motion.g clipPath={`url(#${id}-clip)`} style={{ opacity: lensOpacity }}>
        <motion.circle
          cx={right}
          cy={cy}
          r={r}
          fill={`url(#${id}-lens)`}
          stroke="rgb(255 255 255 / 0.75)"
          strokeWidth={size === 'lg' ? 2 : 1.5}
        />
      </motion.g>

      {a && b && avatar
        ? [
            { p: a, x: leftAvatar, i: 0 },
            { p: b, x: rightAvatar, i: 1 },
          ].map(({ p, x, i }) => (
            <g key={p.name}>
              <motion.circle
                cx={x}
                cy={cy - 12}
                r={avatar}
                fill={`url(#${id}-tint-${i})`}
                stroke="var(--color-ink-950)"
                strokeOpacity={0.5}
                strokeWidth={3}
              />
              <motion.text
                x={x}
                y={cy - 12}
                dy="0.36em"
                textAnchor="middle"
                className="font-display"
                fontSize={26}
                fontWeight={600}
                fill="#fff"
              >
                {p.initial}
              </motion.text>
              <motion.text
                x={x}
                y={cy + avatar + 14}
                textAnchor="middle"
                fontSize={15}
                fontWeight={800}
                fill="currentColor"
                fillOpacity={0.78}
              >
                {p.name}
              </motion.text>
            </g>
          ))
        : null}

      {number ? (
        <motion.text
          x={mid}
          y={cy}
          dy="0.35em"
          textAnchor="middle"
          className="font-display tabular-nums"
          fontSize={number}
          fontWeight={600}
          fill="currentColor"
          style={{ paintOrder: 'stroke' }}
          stroke="rgb(18 14 15 / 0.25)"
          strokeWidth={3}
        >
          {shown}
        </motion.text>
      ) : null}
    </svg>
  )
}
