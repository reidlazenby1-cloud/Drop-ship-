import { AlertTriangle } from 'lucide-react'
import { publicEnv } from '@/lib/env'
import { cn } from '@/lib/utils'

export const LEGAL_UPDATED = 'December 2, 2026'

/** Shown on legal pages until NEXT_PUBLIC_LEGAL_REVIEWED=true (set it after counsel signs off). */
export function DraftNotice() {
  if (publicEnv.legalReviewed) return null
  return (
    <div
      role="note"
      className="border-plate-yellow/60 bg-plate-yellow/10 mb-8 flex gap-3 rounded-2xl border-2 p-4 text-sm"
    >
      <AlertTriangle className="text-plate-yellow mt-0.5 size-5 shrink-0" />
      <p>
        <strong>Draft template, pending legal review.</strong> This document is a starting point written for a US launch
        and must be reviewed and adapted by a qualified lawyer for your company, jurisdictions and data practices before
        you rely on it.
      </p>
    </div>
  )
}

export function DocPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string
  title: string
  intro?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 pt-14 pb-24">
      <p className="text-link text-xs font-black tracking-[0.2em] uppercase">{eyebrow}</p>
      <h1 className="font-display mt-3 text-6xl leading-[0.9] font-black uppercase sm:text-7xl">{title}</h1>
      {intro ? <div className="text-muted-foreground mt-5 text-lg">{intro}</div> : null}
      <div className="mt-10">{children}</div>
    </article>
  )
}

export function Section({
  id,
  title,
  children,
  className,
}: {
  id?: string
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section id={id} className={cn('mt-12 scroll-mt-24', className)}>
      <h2 className="font-display text-3xl leading-none font-black uppercase">{title}</h2>
      <div className="text-foreground/90 [&_a]:text-link [&_strong]:text-foreground mt-4 grid gap-4 text-[15.5px] leading-relaxed [&_a]:font-semibold [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:grid [&_ul]:gap-2">
        {children}
      </div>
    </section>
  )
}
