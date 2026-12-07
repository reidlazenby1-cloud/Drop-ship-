import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

/**
 * The mark: two overlapping circles on a rose tile, with the shared middle filled in. Two people, and the
 * part they have in common. Keep in sync with scripts/generate-icons.ts (run `npm run icons` after changes).
 */
export const MARK_PATHS = {
  tile: { rx: 9, fill: '#e11d52' },
  rings: [
    { cx: 12.5, cy: 16, r: 7 },
    { cx: 19.5, cy: 16, r: 7 },
  ],
  stroke: 2.25,
  lens: 'M16 9.94A7 7 0 0 1 16 22.06A7 7 0 0 1 16 9.94Z',
} as const

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('size-8', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx={MARK_PATHS.tile.rx} fill={MARK_PATHS.tile.fill} />
      {MARK_PATHS.rings.map((ring) => (
        <circle key={ring.cx} {...ring} fill="none" stroke="#fff" strokeWidth={MARK_PATHS.stroke} />
      ))}
      <path d={MARK_PATHS.lens} fill="#fff" />
    </svg>
  )
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className={markClassName} />
      <span className="font-display text-[1.6rem] leading-none font-semibold">{brand.name}</span>
    </span>
  )
}
