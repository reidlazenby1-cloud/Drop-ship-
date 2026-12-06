import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { brand } from '@/config/brand'

/** Split-screen auth layout: brand poster on desktop, focused form on mobile. */
export function AuthShell({
  children,
  headline,
  sub,
}: {
  children: React.ReactNode
  headline: React.ReactNode
  sub?: string
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="grain bg-ink-950 text-ink-50 relative hidden overflow-hidden p-12 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="bg-brand-600/25 absolute -top-40 -right-40 size-[34rem] rounded-full blur-3xl" />
        <div aria-hidden className="bg-iris/15 absolute -bottom-48 -left-24 size-[28rem] rounded-full blur-3xl" />
        <Link href="/" className="relative">
          <Logo />
        </Link>
        <div className="relative">
          <p className="font-display text-[5.5rem] leading-[1] font-semibold">
            Know before
            <br />
            <span className="text-brand-400">you match.</span>
          </p>
          <p className="text-ink-300 mt-6 max-w-md text-lg">
            {brand.signatureFeature} shows what someone is looking for, where they stand on kids and what you share,
            with a score and the reasons behind it.
          </p>
        </div>
        <p className="text-ink-400 relative text-sm">
          18+ only. Real people, moderated photos, zero tolerance for creeps.
        </p>
      </aside>
      <main className="flex flex-col px-5 pt-6 pb-10 sm:px-10">
        <Link href="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-[2.6rem] leading-[1.04] font-semibold text-balance sm:text-5xl">
            {headline}
          </h1>
          {sub ? <p className="text-muted-foreground mt-3 text-base">{sub}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  )
}

export function OrDivider() {
  return (
    <div className="text-muted-foreground my-6 flex items-center gap-3 text-xs font-bold tracking-widest uppercase">
      <span className="bg-border h-px flex-1" />
      or
      <span className="bg-border h-px flex-1" />
    </div>
  )
}
