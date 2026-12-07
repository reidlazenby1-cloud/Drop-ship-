import Link from 'next/link'
import { ArrowDown, BadgeCheck, Lock, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScoreBuild } from '@/components/marketing/landing/score-build'
import { brand } from '@/config/brand'

/**
 * The first screen. The headline is plain server-rendered text (it's the LCP element, so it never waits on
 * an animation); the signature Same Page build runs beside it in a reserved box, so nothing shifts.
 */
export function Hero() {
  return (
    <section className="dark grain bg-ink-950 text-ink-50 relative overflow-hidden">
      <div
        aria-hidden
        className="bg-brand-600/25 pointer-events-none absolute -top-56 right-[-14rem] size-[44rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden
        className="bg-iris/15 pointer-events-none absolute bottom-[-18rem] left-[-14rem] size-[36rem] rounded-full blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl gap-14 px-5 pt-10 pb-20 sm:pt-16 sm:pb-28 lg:grid-cols-[1.08fr_1fr] lg:items-center lg:gap-16 lg:pt-20 lg:pb-32">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase">
            <span className="bg-brand-400 animate-pulse-glow size-2 rounded-full" aria-hidden />
            Free to join · 18+
          </p>
          <h1 className="font-display mt-6 text-[clamp(3.4rem,11vw,6.4rem)] leading-[0.94] font-semibold tracking-[-0.035em] text-balance">
            Dating without the <span className="text-brand-400">guesswork.</span>
          </h1>
          <p className="text-ink-300 mt-6 max-w-xl text-lg leading-relaxed sm:text-xl">
            See what someone wants, where they stand on kids and what you share, before you match. {brand.name} turns it
            into one honest score, {brand.signatureFeature}, and shows its work.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="xl">
              <Link href="/signup">Join free</Link>
            </Button>
            <Button asChild size="xl" variant="ghost" className="text-ink-50 border border-white/15 hover:bg-white/10">
              <Link href="#how-it-works">
                See how it works <ArrowDown />
              </Link>
            </Button>
          </div>
          <ul className="text-ink-300 mt-9 grid gap-2.5 text-sm font-semibold sm:flex sm:flex-wrap sm:gap-x-6">
            <li className="flex items-center gap-2">
              <BadgeCheck aria-hidden strokeWidth={2.25} className="fill-azure size-4 stroke-white" /> Selfie-verified
              badges
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck aria-hidden className="text-brand-400 size-4" /> Safety tools free for everyone
            </li>
            <li className="flex items-center gap-2">
              <Lock aria-hidden className="text-brand-400 size-4" /> Your exact location stays private
            </li>
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <ScoreBuild />
          <div
            aria-hidden
            className="animate-float bg-brand-600 absolute -bottom-16 -left-4 hidden max-w-[15rem] rounded-3xl rounded-bl-md px-4 py-3 text-sm font-bold text-white shadow-2xl [--float-rotate:-3deg] [animation-delay:-3s] sm:block lg:-left-10"
          >
            Tacos Thursday? I know a place with live music.
          </div>
        </div>
      </div>
    </section>
  )
}
