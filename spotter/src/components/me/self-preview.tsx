'use client'

import { useMemo } from 'react'
import { ProfileSlides } from '@/components/cards/profile-slides'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import type { InterestOption } from '@/lib/data/catalog'

export function SelfPreview({
  card,
  viewer,
  interests,
}: {
  card: ProfileCard
  viewer: ViewerSummary
  interests: InterestOption[]
}) {
  const interestLabels = useMemo(
    () => Object.fromEntries(interests.map((i) => [i.id, { label: i.label, emoji: i.emoji }])),
    [interests],
  )
  return <ProfileSlides card={card} viewer={viewer} interestLabels={interestLabels} mode="full" />
}
