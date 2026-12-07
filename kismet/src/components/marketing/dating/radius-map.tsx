import { radarPoints, radarRings } from '@/components/marketing/dating/radar'
import { DEFAULT_DISTANCE_MI, type Metro } from '@/config/dating'
import { cn } from '@/lib/utils'

/**
 * A metro and the biggest places within the default distance, drawn to scale from the city list's coordinates
 * (north up). Static SVG with a fixed viewBox: no layout shift, no client JavaScript. The list next to it
 * carries the same information for screen readers, so the drawing itself is decorative.
 */
export function RadiusMap({
  metro,
  framed = true,
  className,
}: {
  metro: Metro
  /** Glass card with a caption; false for a bare drawing inside another card. */
  framed?: boolean
  className?: string
}) {
  const size = 360
  const c = size / 2
  const R = 156
  const points = radarPoints(metro, R, { fontSize: 12, maxLabels: 5 })
  return (
    <figure className={cn(framed && 'glass rounded-[2rem] p-5 sm:p-6', className)}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="text-ink-50 mx-auto block h-auto w-full max-w-[24rem]"
        aria-hidden
      >
        <defs>
          <radialGradient id={`disc-${metro.slug}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity="0.03" />
          </radialGradient>
        </defs>
        <circle cx={c} cy={c} r={R} fill={`url(#disc-${metro.slug})`} />
        {radarRings(R).map((ring) => {
          const outer = ring.miles === 50
          return (
            <g key={ring.miles}>
              <circle
                cx={c}
                cy={c}
                r={ring.r}
                fill="none"
                stroke={outer ? 'var(--color-brand-400)' : 'currentColor'}
                strokeOpacity={outer ? 0.75 : 0.2}
                strokeWidth={outer ? 1.75 : 1}
                strokeDasharray={outer ? undefined : '3 5'}
              />
              <text
                x={c + 5}
                y={c - ring.r + 13}
                fontSize="10"
                fontWeight={800}
                fill="currentColor"
                fillOpacity={0.55}
                // A dark halo keeps the label legible where a place dot or name sits on the ring.
                stroke="var(--color-ink-950)"
                strokeWidth={3}
                strokeOpacity={0.85}
                paintOrder="stroke"
              >
                {ring.miles} mi
              </text>
            </g>
          )
        })}
        <text x={c} y={14} textAnchor="middle" fontSize="10" fontWeight={800} fill="currentColor" fillOpacity={0.4}>
          N
        </text>
        {points.map((p) => (
          <g key={p.id}>
            <circle cx={c + p.x} cy={c + p.y} r={3.5} fill="currentColor" fillOpacity={0.85} />
            {p.label ? (
              <text
                x={c + p.x + (p.anchor === 'start' ? 8 : -8)}
                y={c + p.y}
                dy="0.35em"
                textAnchor={p.anchor}
                fontSize="12"
                fontWeight={700}
                fill="currentColor"
                fillOpacity={0.85}
              >
                {p.name}
              </text>
            ) : null}
          </g>
        ))}
        {/* The metro itself: the logo's two circles. */}
        <circle cx={c - 6} cy={c} r={11} fill="none" stroke="currentColor" strokeWidth={2} />
        <circle cx={c + 6} cy={c} r={11} fill="none" stroke="var(--color-brand-400)" strokeWidth={2} />
        <path
          d={`M${c} ${c - 9.17}A11 11 0 0 1 ${c} ${c + 9.17}A11 11 0 0 1 ${c} ${c - 9.17}Z`}
          fill="var(--color-brand-400)"
        />
        <text x={c} y={c + 28} textAnchor="middle" fontSize="13" fontWeight={800} fill="currentColor">
          {metro.name}
        </text>
      </svg>
      {framed ? (
        <figcaption className="text-ink-300 mt-3 text-center text-sm">
          {metro.name} and nearby places within the default {DEFAULT_DISTANCE_MI}-mile distance, to scale.
        </figcaption>
      ) : null}
    </figure>
  )
}
