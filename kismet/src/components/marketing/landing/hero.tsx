import Link from 'next/link'
import { ArrowDown, Lock, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SamePageCard } from '@/components/marketing/landing/same-page-card'
import { actionsCopy, brand } from '@/config/brand'
import { SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseScore } from '@/config/showcase'

export function Hero() {
  const maya = SHOWCASE_PEOPLE[0]!
  const { score, reasons } = showcaseScore(SHOWCASE_YOU, maya)

  return (
    <section className="dark grain bg-ink-950 text-ink-50 relative overflow-hidden">
      <div
        aria-hidden
        className="bg-brand-600/25 pointer-events-none absolute -top-48 right-[-10rem] size-[40rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden
        className="bg-iris/15 pointer-events-none absolute bottom-[-16rem] left-[-12rem] size-[34rem] rounded-full blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl gap-24 px-5 pt-12 pb-20 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-12 lg:pt-24 lg:pb-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase">
            <span className="bg-brand-400 animate-pulse-glow size-2 rounded-full" aria-hidden />
            Free to join · 18+
          </p>
          <h1 className="font-display mt-6 text-[clamp(3.25rem,11vw,6.25rem)] leading-[0.98] font-semibold text-balance">
            Dating without the <span className="text-brand-400">guesswork.</span>
          </h1>
          <p className="text-ink-300 mt-6 max-w-xl text-lg sm:text-xl">
            See what someone is looking for, where they stand on kids and what you have in common, before you match.
            {` ${brand.name}`} turns it into one honest score called {brand.signatureFeature}.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="xl">
              <Link href="/signup">Join free</Link>
            </Button>
            <Button asChild size="xl" variant="ghost" className="text-ink-50 border border-white/15 hover:bg-white/10">
              <Link href="#same-page">
                How {brand.signatureFeature} works <ArrowDown />
              </Link>
            </Button>
          </div>
          <ul className="text-ink-300 mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <li className="flex items-center gap-2">
              <ShieldCheck className="text-brand-400 size-4" /> 18+ only, every photo reviewed
            </li>
            <li className="flex items-center gap-2">
              <Lock className="text-brand-400 size-4" /> Your exact location stays private
            </li>
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-md pb-10 sm:pb-0 lg:max-w-none">
          <div
            aria-hidden
            className="animate-float text-ink-950 absolute -top-11 -left-3 z-10 rounded-2xl bg-white px-4 py-2.5 text-sm font-extrabold shadow-2xl [--float-rotate:-4deg] sm:-left-8"
          >
            <span className="font-display text-brand-600 text-xl font-semibold">{actionsCopy.match.title}</span>{' '}
            <span className="text-ink-600">{actionsCopy.match.subtitle}</span>
          </div>

          <SamePageCard you={SHOWCASE_YOU} them={maya} score={score} reasons={reasons} />

          <div
            aria-hidden
            className="animate-float bg-brand-600 absolute -right-2 -bottom-4 max-w-[15rem] sm:-bottom-6 rounded-3xl rounded-br-md px-4 py-3 text-sm font-bold text-white shadow-2xl [--float-rotate:3deg] [animation-delay:-3s] sm:-right-6"
          >
            Tacos Thursday? I know a place with live music.
          </div>
        </div>
      </div>
    </section>
  )
}
