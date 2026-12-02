'use client'

import { useMemo } from 'react'
import { ProfileSlides } from '@/components/cards/profile-slides'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import type { InterestOption, StyleOption } from '@/lib/data/catalog'

export function SelfPreview({
  card,
  viewer,
  interests,
  styles,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  interests: InterestOption[]
  styles: StyleOption[]
}) {
  const interestLabels = useMemo(
    () => Object.fromEntries(interests.map((i) => [i.id, { label: i.label, emoji: i.emoji }])),
    [interests],
  )
  const styleLabels = useMemo(
    () => Object.fromEntries(styles.map((s) => [s.id, { label: s.label, emoji: s.emoji }])),
    [styles],
  )
  return (
    <ProfileSlides card={card} viewer={viewer} interestLabels={interestLabels} styleLabels={styleLabels} mode="full" />
  )
}
