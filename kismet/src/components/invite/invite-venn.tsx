'use client'

import { motion, useReducedMotion } from 'motion/react'
import { springs } from '@/lib/motion'

/** Two 128px circles whose centers sit 88px apart: the shared middle, centered on 0,0 (like the logo). */
const LENS = 'M0,-46.48 A64,64 0 0 1 0,46.48 A64,64 0 0 1 0,-46.48Z'

/**
 * The invite as the logo: the inviter on the left, a dashed circle for you on the right, sliding together
 * until the middle they share lights up.
 */
export function InviteVenn({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  const reduce = useReducedMotion()
  const enter = (x: number) => (reduce ? { x, opacity: 1 } : { x: x * 2.6, opacity: 0 })

  return (
    <div className="relative flex h-40 w-full items-center justify-center" aria-hidden>
      <div className="bg-brand-600/30 absolute size-48 rounded-full blur-3xl" />
      <motion.div
        className="bg-ink-800 absolute size-32 overflow-hidden rounded-full border-4 border-white/90 shadow-2xl"
        initial={enter(-44)}
        animate={{ x: -44, opacity: 1 }}
        transition={{ ...springs.gentle, delay: 0.1 }}
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <span
            className="font-display flex size-full items-center justify-center text-5xl font-semibold text-white"
            style={{ backgroundImage: 'linear-gradient(135deg, #fb7190, #f5b70a)' }}
          >
            {name.charAt(0).toUpperCase()}
          </span>
        )}
      </motion.div>
      <motion.div
        className="border-brand-400 absolute flex size-32 items-center justify-end rounded-full border-[3px] border-dashed bg-white/[0.04] pr-5"
        initial={enter(44)}
        animate={{ x: 44, opacity: 1 }}
        transition={{ ...springs.gentle, delay: 0.1 }}
      >
        <span className="text-brand-200 text-xs font-black tracking-[0.18em] uppercase">You</span>
      </motion.div>
      <motion.svg
        viewBox="-64 -64 128 128"
        className="absolute size-32 overflow-visible"
        initial={reduce ? false : { opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...springs.land, delay: reduce ? 0 : 0.45 }}
      >
        <defs>
          <radialGradient id="invite-lens" cx="50%" cy="38%" r="70%">
            <stop offset="0%" stopColor="var(--color-brand-300)" />
            <stop offset="60%" stopColor="var(--color-brand-500)" />
            <stop offset="100%" stopColor="var(--color-brand-700)" />
          </radialGradient>
          <filter id="invite-glow" x="-100%" y="-50%" width="300%" height="200%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        <path d={LENS} fill="var(--color-brand-500)" filter="url(#invite-glow)" opacity={0.85} />
        <path d={LENS} fill="url(#invite-lens)" opacity={0.92} stroke="white" strokeWidth={3} />
      </motion.svg>
    </div>
  )
}
