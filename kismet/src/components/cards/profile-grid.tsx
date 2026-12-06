'use client'

import { motion } from 'motion/react'
import { Sparkles, Star } from 'lucide-react'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import { publicPhotoUrl } from '@/lib/photos'
import { GOALS } from '@/lib/compat'
import { formatDistance } from '@/lib/utils'
import { SamePageOrb } from './same-page-orb'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { springs } from '@/lib/motion'

export function ProfileGrid({
  cards,
  viewer,
  onOpen,
}: {
  cards: ProfileCard[]
  viewer: ViewerSummary
  onOpen: (card: ProfileCard) => void
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cards.map((card, i) => {
        const goal = card.looking_for ? GOALS[card.looking_for] : null
        const where = formatDistance(card.distance_km, viewer.distance_unit) ?? card.city
        const subtitle = [goal ? `${goal.emoji} ${goal.short}` : null, where].filter(Boolean).join(' · ')
        const cover = card.photos[0]
        return (
          <motion.li
            key={card.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springs.smooth, delay: Math.min(i, 12) * 0.03 }}
          >
            <button
              type="button"
              onClick={() => onOpen(card)}
              aria-label={`Open ${card.name}, ${card.age}${card.score ? `, ${card.score.total}% match` : ''}`}
              className="group bg-ink-900 relative block aspect-[4/5] w-full overflow-hidden rounded-3xl text-left text-white"
            >
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={publicPhotoUrl(cover.thumb_path) ?? ''}
                  alt={`${card.name}, ${card.age}`}
                  loading={i < 6 ? 'eager' : 'lazy'}
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  style={{ backgroundImage: `url(${cover.blur})`, backgroundSize: 'cover' }}
                />
              ) : null}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 pt-16">
                <p className="font-display text-2xl leading-none font-semibold">
                  {card.name} <span className="font-normal text-white/80">{card.age}</span>
                  {card.verified ? <VerifiedBadge className="ml-1" /> : null}
                </p>
                {subtitle ? <p className="mt-1 truncate text-xs font-semibold text-white/75">{subtitle}</p> : null}
              </div>
              {card.score ? (
                <SamePageOrb value={card.score.total} size="sm" className="absolute top-2 right-2" />
              ) : null}
              {card.superliked_you ? (
                <span className="bg-gold text-ink-950 absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold">
                  <Star className="size-3 fill-current" /> Starred you
                </span>
              ) : card.new_here ? (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/35 px-2 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-md">
                  <Sparkles className="size-3" /> New
                </span>
              ) : null}
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}
