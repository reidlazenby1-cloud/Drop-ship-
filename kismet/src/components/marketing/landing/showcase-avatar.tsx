import { cn } from '@/lib/utils'

/** Initial on a gradient disc: stands in for a photo on the website (no stock photos of real people). */
export function ShowcaseAvatar({
  person,
  className,
}: {
  person: { initial: string; tint: string; name: string }
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'font-display flex size-14 shrink-0 items-center justify-center rounded-full text-2xl font-semibold text-white ring-4 ring-[var(--avatar-ring,#120e0f)]',
        className,
      )}
      style={{ backgroundImage: person.tint }}
    >
      {person.initial}
    </span>
  )
}
