'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { percent, shortDay } from '@/lib/analytics/growth'

/**
 * Small charts for /admin/growth, built to the same spec as the Overview's DailyChart:
 * one validated series step per mode (light #6f8c0c, dark #7fa00a, both >= 3:1 on the card),
 * columns <= 24px with a 4px rounded data end and a square baseline, 2px lines, hairline solid
 * gridlines, the latest value labeled, a tooltip on hover AND keyboard focus, and a table view.
 * Text never wears the series color.
 */

const SERIES = '[--series:#6f8c0c] dark:[--series:#7fa00a]'
const HEIGHT = 168
const PAD = { top: 22, right: 16, bottom: 26, left: 40 }

export type ValueFormat = 'percent' | 'decimal'

function formatValue(value: number | null, format: ValueFormat) {
  if (value == null) return '–'
  return format === 'percent' ? percent(value) : value.toFixed(2)
}

function formatTick(value: number, format: ValueFormat) {
  return format === 'percent' ? `${Math.round(value * 100)}%` : value.toFixed(value === 0 ? 0 : 2)
}

/** A clean upper bound for rates and ratios (0–1): 4%, 10%, 20%, 25%, 50%, 100%. */
function niceRateMax(max: number) {
  const pct = Math.max(max * 100, 4)
  const pow = 10 ** Math.floor(Math.log10(pct))
  for (const step of [1, 2, 2.5, 5, 10]) if (step * pow >= pct) return Math.min((step * pow) / 100, 1)
  return 1
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(360)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry!.contentRect.width))))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

function keyNav(count: number, set: React.Dispatch<React.SetStateAction<number | null>>) {
  return (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') set((a) => Math.max(0, (a ?? count - 1) - 1))
    else if (e.key === 'ArrowRight') set((a) => Math.min(count - 1, (a ?? 0) + 1))
    else if (e.key === 'Home') set(0)
    else if (e.key === 'End') set(count - 1)
    else return
    e.preventDefault()
  }
}

function lastIndex<T>(items: T[], predicate: (item: T) => boolean) {
  for (let i = items.length - 1; i >= 0; i--) if (predicate(items[i]!)) return i
  return -1
}

function Tooltip({
  left,
  width,
  value,
  label,
  note,
}: {
  left: number
  width: number
  value: string
  label: string
  note?: string
}) {
  return (
    <div
      className="border-border bg-popover pointer-events-none absolute top-0 z-10 w-max max-w-56 rounded-xl border px-3 py-2 text-xs shadow-lg"
      style={{ left: Math.min(Math.max(left - 70, 0), width - 150) }}
    >
      <div className="flex items-center gap-2">
        <span className="h-0.5 w-3 rounded-full" style={{ background: 'var(--series)' }} aria-hidden />
        <span className="text-sm font-bold tabular-nums">{value}</span>
      </div>
      <div className="text-muted-foreground mt-0.5">{label}</div>
      {note ? <div className="text-muted-foreground">{note}</div> : null}
    </div>
  )
}

function Frame({ title, summary, children }: { title: string; summary?: string; children: React.ReactNode }) {
  return (
    <figure className={cn('border-border bg-card rounded-3xl border p-4', SERIES)}>
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-bold">{title}</span>
        {summary ? <span className="text-muted-foreground text-right text-xs">{summary}</span> : null}
      </figcaption>
      {children}
    </figure>
  )
}

function Gridlines({
  ticks,
  y,
  width,
  format,
}: {
  ticks: number[]
  y: (v: number) => number
  width: number
  format: ValueFormat
}) {
  return ticks.map((t) => (
    <g key={t}>
      <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
      <text
        x={PAD.left - 8}
        y={y(t)}
        dy="0.32em"
        textAnchor="end"
        className="fill-muted-foreground text-[10px] tabular-nums"
      >
        {formatTick(t, format)}
      </text>
    </g>
  ))
}

/** A column path with a 4px rounded data end and a square baseline. */
function columnPath(x: number, y: number, w: number, base: number) {
  const h = base - y
  if (h <= 0) return ''
  const r = Math.min(4, h, w / 2)
  return `M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${base} Z`
}

export type Column = { key: string; label: string; value: number | null; note?: string }

/** Weekly cohorts and similar: one column per period. Null values (nothing to measure yet) draw nothing. */
export function ColumnChart({
  title,
  summary,
  data,
  format,
  emptyNote = 'Nothing to measure yet',
}: {
  title: string
  summary?: string
  data: Column[]
  format: ValueFormat
  emptyNote?: string
}) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)

  const g = useMemo(() => {
    const max = niceRateMax(Math.max(0, ...data.map((d) => d.value ?? 0)))
    const innerW = width - PAD.left - PAD.right
    const innerH = HEIGHT - PAD.top - PAD.bottom
    const band = innerW / Math.max(data.length, 1)
    const barW = Math.max(2, Math.min(24, band * 0.62))
    const x = (i: number) => PAD.left + i * band + (band - barW) / 2
    const y = (v: number) => PAD.top + innerH - (Math.min(v, max) / max) * innerH
    return { max, innerW, innerH, band, barW, x, y, base: PAD.top + innerH, ticks: [0, max / 2, max] }
  }, [data, width])

  const latest = lastIndex(data, (d) => d.value != null)
  const current = active !== null ? data[active] : null
  const labelIdx = data.length ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : []

  return (
    <Frame title={title} summary={summary}>
      <div
        ref={ref}
        className="focus-visible:ring-ring relative mt-2 rounded-xl outline-none focus-visible:ring-2"
        style={{ height: HEIGHT }}
        tabIndex={0}
        role="img"
        aria-label={`${title}: ${data.length} periods${latest >= 0 ? `, latest ${formatValue(data[latest]!.value, format)} for ${data[latest]!.label}` : ''}. Use arrow keys to read each period.`}
        onPointerMove={(e) => {
          const rect = ref.current?.getBoundingClientRect()
          if (!rect || !data.length) return
          const i = Math.floor((e.clientX - rect.left - PAD.left) / g.band)
          setActive(Math.max(0, Math.min(data.length - 1, i)))
        }}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(latest >= 0 ? latest : data.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={keyNav(data.length, setActive)}
      >
        <svg width={width} height={HEIGHT} className="block overflow-visible" aria-hidden>
          <Gridlines ticks={g.ticks} y={g.y} width={width} format={format} />
          {active !== null ? (
            <rect
              x={PAD.left + active * g.band}
              y={PAD.top}
              width={g.band}
              height={g.innerH}
              fill="var(--foreground)"
              opacity={0.04}
            />
          ) : null}
          {data.map((d, i) =>
            d.value != null ? (
              <path
                key={d.key}
                d={columnPath(g.x(i), g.y(d.value), g.barW, g.base)}
                fill="var(--series)"
                opacity={active === null || active === i ? 1 : 0.55}
              />
            ) : null,
          )}
          {latest >= 0 ? (
            <text
              x={g.x(latest) + g.barW / 2}
              y={g.y(data[latest]!.value!) - 6}
              textAnchor={latest === data.length - 1 && g.band < 40 ? 'end' : 'middle'}
              className="fill-foreground text-[11px] font-bold tabular-nums"
            >
              {formatValue(data[latest]!.value, format)}
            </text>
          ) : null}
          {labelIdx.map((i, k) => (
            <text
              key={`${i}-${k}`}
              x={k === 0 ? g.x(i) : k === 2 ? g.x(i) + g.barW : g.x(i) + g.barW / 2}
              y={HEIGHT - 6}
              textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}
              className="fill-muted-foreground text-[10px]"
            >
              {shortDay(data[i]!.key)}
            </text>
          ))}
        </svg>
        {current && active !== null ? (
          <Tooltip
            left={g.x(active) + g.barW / 2}
            width={width}
            value={formatValue(current.value, format)}
            label={current.label}
            note={current.value == null ? emptyNote : current.note}
          />
        ) : null}
        {data.length === 0 || latest < 0 ? (
          <p className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">{emptyNote}</p>
        ) : null}
      </div>
    </Frame>
  )
}

export type TrendPoint = { day: string; value: number | null; note?: string }

/** Daily rate as a 2px line; days with nothing to measure break the line. */
export function TrendChart({
  title,
  summary,
  data,
  format,
  emptyNote = 'Nothing to measure yet',
}: {
  title: string
  summary?: string
  data: TrendPoint[]
  format: ValueFormat
  emptyNote?: string
}) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)

  const g = useMemo(() => {
    const max = niceRateMax(Math.max(0, ...data.map((d) => d.value ?? 0)))
    const innerW = width - PAD.left - PAD.right - 28
    const innerH = HEIGHT - PAD.top - PAD.bottom
    const x = (i: number) => PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
    const y = (v: number) => PAD.top + innerH - (Math.min(v, max) / max) * innerH
    let path = ''
    let pen = false
    const lone: number[] = []
    data.forEach((d, i) => {
      if (d.value == null) {
        pen = false
        return
      }
      path += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)} `
      const prev = data[i - 1]?.value
      const next = data[i + 1]?.value
      if (prev == null && next == null) lone.push(i)
      pen = true
    })
    return { max, innerW, innerH, x, y, path, lone, ticks: [0, max / 2, max] }
  }, [data, width])

  const latest = lastIndex(data, (d) => d.value != null)
  const current = active !== null ? data[active] : null
  const labelIdx = data.length ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : []

  return (
    <Frame title={title} summary={summary}>
      <div
        ref={ref}
        className="focus-visible:ring-ring relative mt-2 rounded-xl outline-none focus-visible:ring-2"
        style={{ height: HEIGHT }}
        tabIndex={0}
        role="img"
        aria-label={`${title}: ${data.length} days${latest >= 0 ? `, latest ${formatValue(data[latest]!.value, format)} on ${shortDay(data[latest]!.day)}` : ''}. Use arrow keys to read daily values.`}
        onPointerMove={(e) => {
          const rect = ref.current?.getBoundingClientRect()
          if (!rect || !data.length) return
          const rel = (e.clientX - rect.left - PAD.left) / g.innerW
          setActive(Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1)))))
        }}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(latest >= 0 ? latest : data.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={keyNav(data.length, setActive)}
      >
        <svg width={width} height={HEIGHT} className="block overflow-visible" aria-hidden>
          <Gridlines ticks={g.ticks} y={g.y} width={width - 28} format={format} />
          <path
            d={g.path}
            fill="none"
            stroke="var(--series)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {g.lone.map((i) => (
            <circle key={i} cx={g.x(i)} cy={g.y(data[i]!.value!)} r={2.5} fill="var(--series)" />
          ))}
          {latest >= 0 ? (
            <>
              <circle cx={g.x(latest)} cy={g.y(data[latest]!.value!)} r={6} fill="var(--card)" />
              <circle cx={g.x(latest)} cy={g.y(data[latest]!.value!)} r={4} fill="var(--series)" />
              <text
                x={g.x(latest) + 9}
                y={g.y(data[latest]!.value!)}
                dy="0.32em"
                className="fill-foreground text-[11px] font-bold tabular-nums"
              >
                {formatValue(data[latest]!.value, format)}
              </text>
            </>
          ) : null}
          {labelIdx.map((i, k) => (
            <text
              key={`${i}-${k}`}
              x={g.x(i)}
              y={HEIGHT - 6}
              textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}
              className="fill-muted-foreground text-[10px]"
            >
              {shortDay(data[i]!.day)}
            </text>
          ))}
          {current && active !== null ? (
            <>
              <line
                x1={g.x(active)}
                x2={g.x(active)}
                y1={PAD.top}
                y2={PAD.top + g.innerH}
                stroke="var(--muted-foreground)"
                strokeWidth={1}
              />
              {current.value != null ? (
                <>
                  <circle cx={g.x(active)} cy={g.y(current.value)} r={6} fill="var(--card)" />
                  <circle cx={g.x(active)} cy={g.y(current.value)} r={4} fill="var(--series)" />
                </>
              ) : null}
            </>
          ) : null}
        </svg>
        {current && active !== null ? (
          <Tooltip
            left={g.x(active)}
            width={width}
            value={formatValue(current.value, format)}
            label={new Date(`${current.day}T00:00:00Z`).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            })}
            note={current.value == null ? emptyNote : current.note}
          />
        ) : null}
        {latest < 0 ? (
          <p className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">{emptyNote}</p>
        ) : null}
      </div>
    </Frame>
  )
}

export type MeterRow = { key: string; label: string; share: number | null; value: string; detail?: string }

/** Funnel steps as meters: the fill is the share of the first step, the track a lighter step of the same hue. */
export function MeterList({ rows, label }: { rows: MeterRow[]; label: string }) {
  return (
    <ol aria-label={label} className={cn('grid gap-3', SERIES)}>
      {rows.map((row) => (
        <li
          key={row.key}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[11rem_minmax(0,1fr)_7.5rem]"
        >
          <span className="col-start-1 row-start-1 text-sm font-bold">{row.label}</span>
          <span
            className="col-span-2 row-start-2 h-2.5 overflow-hidden rounded-full sm:col-span-1 sm:col-start-2 sm:row-start-1"
            style={{ background: 'color-mix(in oklab, var(--series) 16%, var(--card))' }}
            role="meter"
            aria-label={row.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={row.share == null ? 0 : Math.round(row.share * 100)}
            aria-valuetext={`${row.value}${row.share == null ? '' : `, ${percent(row.share)}`}`}
          >
            <span
              className="block h-full rounded-full"
              style={{ width: `${Math.max(0, Math.min(1, row.share ?? 0)) * 100}%`, background: 'var(--series)' }}
            />
          </span>
          <span className="col-start-2 row-start-1 text-right text-sm sm:col-start-3">
            <span className="font-extrabold tabular-nums">{row.value}</span>
            <span className="text-muted-foreground ml-1.5 tabular-nums">{percent(row.share)}</span>
          </span>
          {row.detail ? (
            <span className="text-muted-foreground col-span-2 row-start-3 -mt-1 text-xs sm:col-span-1 sm:col-start-2 sm:row-start-2">
              {row.detail}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  )
}

export type Segment = { key: string; label: string; value: number; display: string; tone: 'plus' | 'select' }

const TONES = {
  plus: { fill: 'var(--tone-plus)', ink: '#ffffff' },
  select: { fill: 'var(--tone-select)', ink: '#120e0f' },
}

/**
 * One whole split into parts (MRR by tier): a tall 28px segmented bar, 2px surface gaps, 4px corners,
 * each part's share printed inside when it fits (white on Plus, near-black on Select, by luminance),
 * a legend in block order, and every part's name, amount and share on hover and keyboard focus.
 * Plus #e11d52 / #f43f68 and Select #c28400 / #cc9200, validated as a pair on the card in each mode.
 */
export function SegmentedBar({
  label,
  segments,
  emptyNote,
}: {
  label: string
  segments: Segment[]
  emptyNote: string
}) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState<string | null>(null)
  const total = segments.reduce((s, p) => s + p.value, 0)
  const parts = segments.filter((p) => p.value > 0)
  const gaps = Math.max(parts.length - 1, 0) * 2
  const current = parts.find((p) => p.key === active)
  const placed = parts.map((p, i) => {
    const w = total > 0 ? (p.value / total) * (width - gaps) : 0
    const before = parts.slice(0, i).reduce((sum, q) => sum + q.value, 0)
    const left = total > 0 ? (before / total) * (width - gaps) + i * 2 : 0
    return { ...p, left, w, share: total > 0 ? p.value / total : 0 }
  })

  return (
    <div className="[--tone-plus:#e11d52] [--tone-select:#c28400] dark:[--tone-plus:#f43f68] dark:[--tone-select:#cc9200]">
      <div ref={ref} className="relative" role="group" aria-label={label}>
        {total > 0 ? (
          <div className="flex h-7 gap-[2px]">
            {placed.map((p) => {
              const text = percent(p.share, 0)
              const fits = p.w >= text.length * 7.5 + 16
              return (
                <div
                  key={p.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${p.label}: ${p.display}, ${percent(p.share)}`}
                  onPointerEnter={() => setActive(p.key)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(p.key)}
                  onBlur={() => setActive(null)}
                  className="focus-visible:ring-ring flex h-full items-center rounded-[4px] px-2 outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  style={{
                    width: p.w,
                    background: TONES[p.tone].fill,
                    opacity: active && active !== p.key ? 0.7 : 1,
                  }}
                >
                  {fits ? (
                    <span className="text-xs font-extrabold" style={{ color: TONES[p.tone].ink }}>
                      {text}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="border-border text-muted-foreground flex h-7 items-center rounded-[4px] border px-3 text-xs">
            {emptyNote}
          </div>
        )}
        {current ? (
          <div
            className="border-border bg-popover pointer-events-none absolute top-9 z-10 w-max rounded-xl border px-3 py-2 text-xs shadow-lg"
            style={{
              left: Math.min(Math.max((placed.find((p) => p.key === current.key)?.left ?? 0) - 8, 0), width - 160),
            }}
          >
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-[2px]" style={{ background: TONES[current.tone].fill }} aria-hidden />
              <span className="text-sm font-bold tabular-nums">{current.display}</span>
            </div>
            <div className="text-muted-foreground mt-0.5">
              {current.label} · {percent(current.value / total)} of the total
            </div>
          </div>
        ) : null}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Legend">
        {segments.map((p) => (
          <li key={p.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-[2px]" style={{ background: TONES[p.tone].fill }} aria-hidden />
            <span className="font-bold">{p.label}</span>
            <span className="text-muted-foreground tabular-nums">{p.display}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** "View as table": every charted value reachable without hovering. */
export function TableToggle({ children, label = 'View as table' }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="text-link text-sm font-bold hover:underline"
      >
        {open ? 'Hide table' : label}
      </button>
      {open ? <div className="border-border mt-3 overflow-x-auto rounded-2xl border">{children}</div> : null}
    </div>
  )
}
