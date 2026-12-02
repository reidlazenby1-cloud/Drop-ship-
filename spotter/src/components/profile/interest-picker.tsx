'use client'

import { useMemo } from 'react'
import { Chip } from '@/components/ui/misc'
import type { InterestOption } from '@/lib/data/catalog'

const CATEGORY_LABEL: Record<string, string> = {
  fitness: 'Fitness life',
  food: 'Fuel',
  culture: 'Culture',
  life: 'Life',
}

export function InterestPicker({
  interests,
  value,
  onChange,
  max = 10,
}: {
  interests: InterestOption[]
  value: string[]
  onChange: (v: string[]) => void
  max?: number
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, InterestOption[]>()
    for (const i of interests) map.set(i.category, [...(map.get(i.category) ?? []), i])
    return [...map.entries()]
  }, [interests])

  return (
    <div className="flex flex-col gap-6">
      {grouped.map(([category, items]) => (
        <section key={category}>
          <h3 className="text-muted-foreground mb-2.5 text-xs font-black tracking-widest uppercase">
            {CATEGORY_LABEL[category] ?? category}
          </h3>
          <div className="flex flex-wrap gap-2">
            {items.map((item) => {
              const selected = value.includes(item.id)
              return (
                <Chip
                  key={item.id}
                  selected={selected}
                  disabled={!selected && value.length >= max}
                  onClick={() => onChange(selected ? value.filter((x) => x !== item.id) : [...value, item.id])}
                >
                  <span aria-hidden>{item.emoji}</span> {item.label}
                </Chip>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
