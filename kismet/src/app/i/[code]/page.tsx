import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Heart, ListChecks, MessageCircleHeart } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { InviteHero, InviteHeroSkeleton } from '@/components/invite/invite-landing'
import { SamePageCard } from '@/components/marketing/landing/same-page-card'
import { getViewer } from '@/lib/auth/viewer'
import { lookupInvite } from '@/lib/server/referrals'
import { SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseScore } from '@/config/showcase'
import { brand } from '@/config/brand'

/**
 * A member's personal invite link. The proxy remembers the code in an httpOnly cookie; this page shows who
 * sent it (first name, photo only if they opted in) and pitches Same Page. Never indexed.
 */
export async function generateMetadata({ params }: PageProps<'/i/[code]'>): Promise<Metadata> {
  const { code } = await params
  const viewer = await getViewer()
  const invite = await lookupInvite(code, viewer?.id ?? null)
  const title =
    invite.status === 'ok' ? `${invite.name} invited you to ${brand.name}` : `You’re invited to ${brand.name}`
  const description = `${brand.shortPitch} ${brand.signatureFeature} shows what someone is looking for and how well you fit, before you match. Free to join, 18+.`
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: { type: 'website', siteName: brand.name, title, description },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default function InvitePage(props: PageProps<'/i/[code]'>) {
  const example = SHOWCASE_PEOPLE[0]!
  const { score, reasons } = showcaseScore(SHOWCASE_YOU, example)
  const steps = [
    { icon: ListChecks, title: 'Say what you want', body: 'Long-term or not, kids, drinking, smoking. Ten seconds.' },
    { icon: Heart, title: 'See where you overlap', body: 'A score out of 100 on every profile, with the reasons.' },
    {
      icon: MessageCircleHeart,
      title: 'Match with a head start',
      body: 'No mixed signals, and an easy first message.',
    },
  ]

  return (
    <div className="dark grain bg-ink-950 text-ink-50 relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="bg-brand-600/25 pointer-events-none absolute -top-48 right-[-10rem] size-[40rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden
        className="bg-iris/15 pointer-events-none absolute bottom-[-16rem] left-[-12rem] size-[34rem] rounded-full blur-3xl"
      />
      <header className="relative mx-auto flex max-w-6xl items-center px-5 pt-[max(env(safe-area-inset-top),1.25rem)]">
        <Link href="/" aria-label={`${brand.name} home`}>
          <Logo />
        </Link>
      </header>

      <main
        id="main"
        className="relative mx-auto grid max-w-6xl gap-16 px-5 pt-8 pb-14 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14 lg:pt-4"
      >
        <Suspense fallback={<InviteHeroSkeleton />}>
          <InviteHeroLoader params={props.params} />
        </Suspense>

        <section aria-labelledby="same-page-heading" className="mx-auto w-full max-w-md lg:max-w-none">
          <p className="text-brand-300 text-xs font-extrabold tracking-[0.16em] uppercase">
            Why {brand.name} is different
          </p>
          <h2 id="same-page-heading" className="font-display mt-2 text-[2.1rem] leading-[1.04] font-semibold">
            Know where you stand before you match.
          </h2>
          <div className="mt-6">
            <SamePageCard you={SHOWCASE_YOU} them={example} score={score} reasons={reasons} />
          </div>
          <ol className="mt-6 grid gap-3">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="flex items-start gap-3">
                <span className="bg-brand-600/20 text-brand-300 flex size-10 shrink-0 items-center justify-center rounded-2xl">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-extrabold">
                    <span className="sr-only">Step {i + 1}: </span>
                    {title}
                  </span>
                  <span className="text-ink-300 block text-sm">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="text-ink-400 relative mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 px-5 py-6 text-xs">
        <span>18+ only.</span>
        <Link href="/safety" className="hover:text-ink-50">
          Safety
        </Link>
        <Link href="/terms" className="hover:text-ink-50">
          Terms
        </Link>
        <Link href="/privacy" className="hover:text-ink-50">
          Privacy
        </Link>
        <Link href="/guidelines" className="hover:text-ink-50">
          Community Guidelines
        </Link>
      </footer>
    </div>
  )
}

async function InviteHeroLoader({ params }: { params: PageProps<'/i/[code]'>['params'] }) {
  const { code } = await params
  const viewer = await getViewer()
  const invite = await lookupInvite(code, viewer?.id ?? null)
  return <InviteHero invite={invite} viewer={viewer ? { status: viewer.profile.status } : null} />
}
