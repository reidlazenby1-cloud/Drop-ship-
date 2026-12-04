import type { LucideProps } from 'lucide-react'

/**
 * The logo's two circles as a 24px line icon, drawn to match lucide's style (used for the Discover tab).
 * The shared middle takes the icon's `fill`, so `fill-primary` on the active tab lights up just the overlap.
 */
export function VennIcon({ size = 24, color = 'currentColor', strokeWidth = 2, className, ...props }: LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      {...props}
    >
      <path d="M12 6.23A6.5 6.5 0 0 1 12 17.77A6.5 6.5 0 0 1 12 6.23Z" stroke="none" />
      <circle cx="9" cy="12" r="6.5" fill="none" />
      <circle cx="15" cy="12" r="6.5" fill="none" />
    </svg>
  )
}
