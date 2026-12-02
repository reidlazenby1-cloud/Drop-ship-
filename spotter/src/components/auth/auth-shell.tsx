import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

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
      <aside className="grain bg-iron-950 text-iron-50 relative hidden overflow-hidden p-12 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="bg-volt-400/15 absolute -top-40 -right-40 size-[34rem] rounded-full blur-3xl" />
        <div aria-hidden className="bg-plate-red/15 absolute -bottom-48 -left-24 size-[28rem] rounded-full blur-3xl" />
        <Link href="/" className="relative">
          <Logo />
        </Link>
        <div className="relative">
          <p className="font-display text-[7rem] leading-[0.85] font-black tracking-tight uppercase">
            Lift.
            <br />
            Match.
            <br />
            <span className="text-volt-400">Repeat.</span>
          </p>
          <p className="text-iron-300 mt-6 max-w-md text-lg">
            Split Sync pairs you with people who train like you: same leg day, same 6am, same rest day for date night.
          </p>
        </div>
        <p className="text-iron-400 relative text-sm">
          18+ only. Real people, moderated photos, zero tolerance for creeps.
        </p>
      </aside>
      <main className="flex flex-col px-5 pt-6 pb-10 sm:px-10">
        <Link href="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-5xl leading-[0.9] font-black uppercase sm:text-6xl">{headline}</h1>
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
