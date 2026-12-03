'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { compact } from '@/lib/format'

/**
 * Single-series daily chart (small multiple). Spec, per the dataviz method:
 * 2px line, 10% area wash, hairline solid gridlines, end dot r=4 with a 2px surface ring,
 * the latest value labeled at the line end, crosshair + tooltip on hover AND keyboard focus.
 * Series color is a validated step per mode: light #6f8c0c, dark #7fa00a (both >= 3:1 on the card).
 * Text never wears the series color.
 */
export type Point = { day: string; value: number }

const HEIGHT = 168
const PAD = { top: 18, right: 44, bottom: 26, left: 40 }

function niceMax(max: number) {
  if (max <= 4) return 4
  const pow = 10 ** Math.floor(Math.log10(max))
  const steps = [1, 2, 2.5, 5, 10]
  for (const s of steps) if (s * pow >= max) return s * pow
  return 10 * pow
}

function formatDay(day: string, withWeekday = false) {
  const d = new Date(`${day}T00:00:00Z`)
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    weekday: withWeekday ? 'short' : undefined,
    timeZone: 'UTC',
  })
}

export function DailyChart({ title, data, unit }: { title: string; data: Point[]; unit: string }) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(360)
  const [active, setActive] = useState<number | null>(null)
  const gradientId = useId()

  useEffect(() => {
    const el = container.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry!.contentRect.width))))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const geometry = useMemo(() => {
    const max = niceMax(Math.max(0, ...data.map((d) => d.value)))
    const innerW = width - PAD.left - PAD.right
    const innerH = HEIGHT - PAD.top - PAD.bottom
    const x = (i: number) => PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
    const y = (v: number) => PAD.top + innerH - (v / max) * innerH
    const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ')
    const area = data.length ? `${line} L${x(data.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : ''
    const ticks = [0, max / 2, max]
    return { max, innerW, innerH, x, y, line, area, ticks }
  }, [data, width])

  const total = data.reduce((sum, d) => sum + d.value, 0)
  const last = data[data.length - 1]
  const activePoint = active !== null ? data[active] : null

  const pick = (clientX: number) => {
    const rect = container.current?.getBoundingClientRect()
    if (!rect || data.length === 0) return
    const rel = clientX - rect.left - PAD.left
    const i = Math.round((rel / geometry.innerW) * (data.length - 1))
    setActive(Math.max(0, Math.min(data.length - 1, i)))
  }

  return (
    <figure className="border-border bg-card rounded-3xl border p-4 [--series:#6f8c0c] dark:[--series:#7fa00a]">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-bold">{title}</span>
        <span className="text-muted-foreground text-xs">
          {compact(total)} {unit} · {data.length} days
        </span>
      </figcaption>
      <div
        ref={container}
        className="focus-visible:ring-ring relative mt-2 rounded-xl outline-none focus-visible:ring-2"
        style={{ height: HEIGHT }}
        tabIndex={0}
        role="img"
        aria-label={`${title}: ${data.length} days, latest ${last ? `${last.value} on ${formatDay(last.day)}` : 'no data'}. Use arrow keys to read daily values.`}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(data.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? data.length - 1) - 1))
          if (e.key === 'ArrowRight') setActive((a) => Math.min(data.length - 1, (a ?? 0) + 1))
          if (e.key === 'Home') setActive(0)
          if (e.key === 'End') setActive(data.length - 1)
        }}
      >
        <svg width={width} height={HEIGHT} className="block overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--series)" stopOpacity="0.14" />
              <stop offset="1" stopColor="var(--series)" stopOpacity="0.06" />
            </linearGradient>
          </defs>
          {geometry.ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={geometry.y(t)}
                y2={geometry.y(t)}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={geometry.y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[10px] tabular-nums"
              >
                {compact(t)}
              </text>
            </g>
          ))}
          {data.length ? (
            <>
              {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i, k) => (
                <text
                  key={`${i}-${k}`}
                  x={geometry.x(i)}
                  y={HEIGHT - 6}
                  textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}
                  className="fill-muted-foreground text-[10px]"
                >
                  {formatDay(data[i]!.day)}
                </text>
              ))}
              <path d={geometry.area} fill={`url(#${gradientId})`} />
              <path
                d={geometry.line}
                fill="none"
                stroke="var(--series)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {last ? (
                <>
                  <circle cx={geometry.x(data.length - 1)} cy={geometry.y(last.value)} r={6} fill="var(--card)" />
                  <circle cx={geometry.x(data.length - 1)} cy={geometry.y(last.value)} r={4} fill="var(--series)" />
                  <text
                    x={geometry.x(data.length - 1) + 9}
                    y={geometry.y(last.value)}
                    dy="0.32em"
                    className="fill-foreground text-[11px] font-bold tabular-nums"
                  >
                    {compact(last.value)}
                  </text>
                </>
              ) : null}
              {activePoint && active !== null ? (
                <>
                  <line
                    x1={geometry.x(active)}
                    x2={geometry.x(active)}
                    y1={PAD.top}
                    y2={PAD.top + geometry.innerH}
                    stroke="var(--muted-foreground)"
                    strokeWidth={1}
                  />
                  <circle cx={geometry.x(active)} cy={geometry.y(activePoint.value)} r={6} fill="var(--card)" />
                  <circle cx={geometry.x(active)} cy={geometry.y(activePoint.value)} r={4} fill="var(--series)" />
                </>
              ) : null}
            </>
          ) : null}
        </svg>
        {activePoint && active !== null ? (
          <div
            className="border-border bg-popover pointer-events-none absolute top-0 z-10 rounded-xl border px-3 py-2 text-xs shadow-lg"
            style={{
              left: Math.min(Math.max(geometry.x(active) - 60, 0), width - 130),
            }}
          >
            <div className="flex items-center gap-2">
              <span className="h-0.5 w-3 rounded-full" style={{ background: 'var(--series)' }} aria-hidden />
              <span className="text-sm font-bold tabular-nums">{activePoint.value.toLocaleString('en-US')}</span>
              <span className="text-muted-foreground">{unit}</span>
            </div>
            <div className="text-muted-foreground mt-0.5">{formatDay(activePoint.day, true)}</div>
          </div>
        ) : null}
        {data.length === 0 ? (
          <p className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">No data yet</p>
        ) : null}
      </div>
    </figure>
  )
}

/** The table view: every value reachable without hovering. */
export function MetricsTable({
  rows,
  columns,
}: {
  rows: Record<string, number | string>[]
  columns: { key: string; label: string }[]
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="text-link text-sm font-bold hover:underline"
      >
        {open ? 'Hide table' : 'View as table'}
      </button>
      {open ? (
        <div className="border-border mt-3 overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground text-left text-xs tracking-wider uppercase">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} scope="col" className={cn('px-3 py-2 font-bold', c.key !== 'day' && 'text-right')}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((row) => (
                <tr key={String(row.day)} className="border-border border-t">
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn('px-3 py-2', c.key === 'day' ? 'font-semibold' : 'text-right tabular-nums')}
                    >
                      {c.key === 'day' ? formatDay(String(row.day), true) : Number(row[c.key]).toLocaleString('en-US')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  )
}
