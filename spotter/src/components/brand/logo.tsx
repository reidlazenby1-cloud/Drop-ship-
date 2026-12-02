import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

/** Barbell mark in a volt plate. */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('size-8', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx="9" fill="#D4FF3A" />
      <rect x="4.5" y="14.5" width="23" height="3" rx="1.5" fill="#0B0B0C" />
      <rect x="7" y="8.5" width="4.5" height="15" rx="1.75" fill="#0B0B0C" />
      <rect x="20.5" y="8.5" width="4.5" height="15" rx="1.75" fill="#0B0B0C" />
    </svg>
  )
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className={markClassName} />
      <span className="font-display text-2xl leading-none font-black tracking-wide uppercase">{brand.name}</span>
    </span>
  )
}
