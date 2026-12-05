import { BadgeCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

/** The photo-verified seal. Sized in em so it sits on the baseline of whatever name it follows. */
export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <span title="Photo verified" className="inline-flex align-[-0.1em]">
      <BadgeCheck
        role="img"
        aria-label="Photo verified"
        strokeWidth={2.25}
        className={cn('fill-azure size-[0.85em] shrink-0 stroke-white', className)}
      />
    </span>
  )
}
