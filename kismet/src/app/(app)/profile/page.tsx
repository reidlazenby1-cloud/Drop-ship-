import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import Link from 'next/link'
import { ChevronRight, Crown, Eye, Gift, PencilLine, Settings, ShieldCheck, Clock } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getCatalog } from '@/lib/data/catalog'
import { getEntitlements, getViewerSummary } from '@/lib/data/app'
import { getMyPhotos } from '@/lib/data/me'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/misc'
import { NotificationBell } from '@/components/app/nav'
import { SelfPreview } from '@/components/me/self-preview'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import type { VerificationState } from '@/lib/verification'
import { brand } from '@/config/brand'
import { REFERRAL_RULES, rewardSummary } from '@/config/referrals'
import type { ProfileCard } from '@/lib/types'

export const metadata: Metadata = { title: 'Your profile' }

export default function ProfilePage() {
  return (
    <Reveal
      fallback={
        <div className="mx-auto max-w-3xl p-4">
          <div className="skeleton h-40 rounded-3xl" />
          <div className="skeleton mt-4 h-[60dvh] rounded-3xl" />
        </div>
      }
    >
      <ProfileLoader />
    </Reveal>
  )
}

async function ProfileLoader() {
  const viewer = await requireMember('/profile')
  const supabase = await createClient()
  const [self, summary, catalog, entitlements, photos, verification] = await Promise.all([
    supabase.rpc('get_profile', { p_user: viewer.id }),
    getViewerSummary(supabase, viewer),
    getCatalog(),
    getEntitlements(supabase),
    getMyPhotos(supabase, viewer.id),
    supabase.rpc('get_verification'),
  ])
  const verify = (verification.data as unknown as VerificationState | null)?.status ?? 'none'
  const card = self.data as unknown as ProfileCard
  const publicCard: ProfileCard = { ...card, photos: card.photos.filter((p) => p.status === 'approved'), score: null }
  const pending = photos.filter((p) => p.status !== 'approved').length
  const cover = photos[0]
  const p = viewer.profile

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-10 lg:px-8 lg:pt-6">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-4xl leading-none font-semibold">You</h1>
        <div className="flex items-center gap-1">
          <NotificationBell className="lg:hidden" />
          <Link
            href="/settings"
            aria-label="Settings"
            className="hover:bg-foreground/8 inline-flex size-11 items-center justify-center rounded-full lg:hidden"
          >
            <Settings className="size-6" />
          </Link>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-4">
          <section className="border-border bg-card flex items-center gap-4 rounded-3xl border p-4">
            <div className="bg-muted relative size-20 shrink-0 overflow-hidden rounded-2xl">
              {cover?.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover.thumbUrl} alt="Your cover photo" className="size-full object-cover" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-3xl leading-none font-semibold">
                {p.display_name} <span className="text-muted-foreground">{card.age}</span>
                {p.verified_at ? <VerifiedBadge className="ml-1.5 size-[0.75em]" /> : null}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">{p.city_label}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {entitlements.premium ? (
                  <Badge tone="brand">
                    <Crown className="size-3" /> {brand.premiumName}
                  </Badge>
                ) : null}
                {p.status === 'paused' ? <Badge tone="muted">Paused</Badge> : null}
                {pending > 0 ? (
                  <Badge tone="muted">
                    <Clock className="size-3" /> {pending} in review
                  </Badge>
                ) : null}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3">
            <Button asChild size="lg">
              <Link href="/profile/edit">
                <PencilLine /> Edit profile
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/settings">
                <Settings /> Settings
              </Link>
            </Button>
          </div>

          {verify !== 'approved' ? (
            <Link
              href="/verify"
              className="border-border bg-card hover:bg-foreground/5 flex items-center gap-4 rounded-3xl border p-4 transition"
            >
              <span className="from-azure/25 to-brand-500/15 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br">
                {verify === 'pending' ? <Clock className="text-azure size-6" /> : <VerifiedBadge className="size-7" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">
                  {verify === 'pending'
                    ? 'Verification in review'
                    : verify === 'rejected'
                      ? 'Verification didn’t pass'
                      : 'Get verified'}
                </span>
                <span className="text-muted-foreground block text-sm">
                  {verify === 'pending'
                    ? 'We’re comparing your selfie with your photos.'
                    : verify === 'rejected'
                      ? 'See why and try again with a new pose.'
                      : 'A one-minute selfie check earns you the badge.'}
                </span>
              </span>
              <ChevronRight className="text-muted-foreground size-5" />
            </Link>
          ) : null}

          {!entitlements.premium ? (
            <Link
              href="/premium"
              className="group bg-ink-950 text-ink-50 relative overflow-hidden rounded-3xl p-5 transition-transform active:scale-[0.99]"
            >
              <div
                aria-hidden
                className="bg-brand-400/25 absolute -top-10 -right-10 size-40 rounded-full blur-3xl transition-opacity group-hover:opacity-80"
              />
              <p className="text-brand-400 relative flex items-center gap-2 text-xs font-black tracking-[0.2em] uppercase">
                <Crown className="size-4" /> {brand.premiumName}
              </p>
              <p className="font-display relative mt-1 text-3xl leading-none font-semibold">See who likes you</p>
              <p className="text-ink-300 relative mt-1 text-sm">
                Unlimited likes, more daily picks, stars, rewind and dealbreaker filters.
              </p>
            </Link>
          ) : null}

          <Link
            href="/invite"
            className="border-border bg-card hover:bg-foreground/5 flex items-center gap-4 rounded-3xl border p-4 transition"
          >
            <span className="from-gold/30 to-brand-500/20 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br">
              <Gift className="text-brand-500 size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">Invite friends</span>
              <span className="text-muted-foreground block text-sm first-letter:uppercase">
                {rewardSummary(REFERRAL_RULES)} once they’re set up.
              </span>
            </span>
            <ChevronRight className="text-muted-foreground size-5" />
          </Link>

          <Link
            href="/safety"
            className="border-border hover:bg-foreground/5 flex items-center gap-3 rounded-3xl border p-4"
          >
            <ShieldCheck className="text-link size-6" />
            <div>
              <p className="font-bold">Safety center</p>
              <p className="text-muted-foreground text-sm">Dating safety tips, reporting, and how we moderate.</p>
            </div>
          </Link>
        </div>

        <section aria-labelledby="preview-heading">
          <h2
            id="preview-heading"
            className="text-muted-foreground mb-3 flex items-center gap-2 text-sm font-black tracking-wider uppercase"
          >
            <Eye className="size-4" /> How others see you
          </h2>
          {publicCard.photos.length === 0 ? (
            <div className="border-border text-muted-foreground flex aspect-[4/5.4] items-center justify-center rounded-[2rem] border-2 border-dashed p-8 text-center">
              Your photos are still in review. Your preview shows up once at least one is approved.
            </div>
          ) : (
            <div className="shadow-card aspect-[4/5.4] overflow-hidden rounded-[2rem]">
              <SelfPreview card={publicCard} viewer={summary} interests={catalog.interests} />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
