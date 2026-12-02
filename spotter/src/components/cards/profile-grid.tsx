'use client'

import { motion } from 'motion/react'
import { Zap } from 'lucide-react'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import { publicPhotoUrl } from '@/lib/photos'
import { syncFacts, syncHeadline } from '@/lib/training'
import { formatDistance } from '@/lib/utils'
import { ScoreRing } from './score-ring'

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
        const headline = syncHeadline(
          syncFacts(
            { split: viewer.split, window: viewer.train_window, styles: viewer.train_styles },
            { split: card.split, window: card.train_window, styles: card.train_styles },
          ),
        )
        const cover = card.photos[0]
        return (
          <motion.li
            key={card.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 12) * 0.03, type: 'spring', stiffness: 300, damping: 28 }}
          >
            <button
              type="button"
              onClick={() => onOpen(card)}
              aria-label={`Open ${card.name}, ${card.age}${card.score ? `, ${card.score.total}% match` : ''}`}
              className="group bg-iron-900 relative block aspect-[4/5] w-full overflow-hidden rounded-3xl text-left text-white"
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
                <p className="font-display text-2xl leading-none font-black uppercase">
                  {card.name} <span className="text-white/80">{card.age}</span>
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-white/75">
                  {headline ?? formatDistance(card.distance_km, viewer.distance_unit) ?? card.city}
                </p>
              </div>
              {card.score ? <ScoreRing value={card.score.total} size="sm" className="absolute top-2 right-2" /> : null}
              {card.superliked_you ? (
                <span className="bg-plate-red absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase">
                  <Zap className="size-3 fill-current" /> Maxed out
                </span>
              ) : null}
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}
