import Link from 'next/link'
import { ArrowRight, Lock, ShieldCheck, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VennMark } from '@/components/brand/venn-mark'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { InviteVenn } from '@/components/invite/invite-venn'
import { continueWithInvite } from '@/app/i/actions'
import { publicPhotoUrl } from '@/lib/photos'
import { plural } from '@/config/referrals'
import { brand } from '@/config/brand'
import type { InviteLookup } from '@/lib/server/referrals'

type ViewerState = { status: string } | null

/** The top of the public invite page: who invited you, what you get, and one clear next step. */
export function InviteHero({ invite, viewer }: { invite: InviteLookup; viewer: ViewerState }) {
  if (invite.status !== 'ok') return <UnavailableInvite invite={invite} viewer={viewer} />
  const stars = invite.rules.invitee_stars

  return (
    <section
      aria-labelledby="invite-heading"
      className="flex flex-col items-center text-center lg:items-start lg:text-left"
    >
      <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase">
        <span className="bg-brand-400 animate-pulse-glow size-2 rounded-full" aria-hidden />
        Personal invite
      </p>
      <div className="mt-6 w-full max-w-sm lg:mt-3 lg:max-w-[17rem]">
        <InviteVenn name={invite.name} photoUrl={publicPhotoUrl(invite.photo)} />
      </div>
      <h1
        id="invite-heading"
        className="font-display mt-6 text-[clamp(2.75rem,10vw,4rem)] leading-[0.98] font-semibold text-balance lg:mt-4"
      >
        <span className="text-brand-400">
          {invite.name}
          {invite.verified ? <VerifiedBadge className="ml-1 size-[0.55em]" /> : null}
        </span>{' '}
        invited you to {brand.name}.
      </h1>
      <p className="text-ink-300 mt-5 max-w-xl text-lg lg:mt-4">
        The dating app that shows what someone is looking for, where they stand on kids and what you have in common,
        before you match.
      </p>

      <div className="mt-7 flex w-full max-w-xl items-start gap-4 rounded-3xl border border-white/10 bg-white/[0.05] p-4 text-left backdrop-blur lg:mt-5">
        <span className="bg-gold text-ink-950 flex size-11 shrink-0 items-center justify-center rounded-2xl">
          <Star className="size-5 fill-current" aria-hidden />
        </span>
        <span>
          <span className="block font-extrabold">
            {plural(stars, 'star')} on {invite.name}
          </span>
          <span className="text-ink-300 block text-sm">
            Finish your profile and we&apos;ll add {plural(stars, 'star')} to your account. A star puts you at the top
            of someone&apos;s likes.
          </span>
        </span>
      </div>

      <div className="mt-7 w-full max-w-xl lg:mt-5">
        <InviteAction invite={invite} viewer={viewer} />
      </div>

      <ul className="text-ink-400 mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold lg:justify-start">
        <li className="flex items-center gap-1.5">
          <ShieldCheck className="text-brand-400 size-4" aria-hidden /> Free to join, 18+ only
        </li>
        <li className="flex items-center gap-1.5">
          <Lock className="text-brand-400 size-4" aria-hidden /> Your exact location stays private
        </li>
      </ul>
    </section>
  )
}

function InviteAction({ invite, viewer }: { invite: Extract<InviteLookup, { status: 'ok' }>; viewer: ViewerState }) {
  if (!viewer) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button asChild size="xl" className="w-full sm:w-auto">
          <Link href="/signup">
            Join {brand.name} <ArrowRight />
          </Link>
        </Button>
        <p className="text-ink-300 text-sm">
          Already a member?{' '}
          <Link href="/login" className="text-ink-50 font-bold underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    )
  }
  if (viewer.status === 'onboarding') {
    return (
      <form action={continueWithInvite} className="flex flex-col gap-2">
        <Button type="submit" size="xl" className="w-full sm:w-auto">
          Finish your profile <ArrowRight />
        </Button>
        <p className="text-ink-300 text-sm">
          This adds {invite.name}&apos;s invite to your account (one per account). Your stars arrive when your profile
          is done.
        </p>
      </form>
    )
  }
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-left">
      <p className="font-extrabold">
        {invite.is_self ? 'This is your invite link.' : `You’re already on ${brand.name}.`}
      </p>
      <p className="text-ink-300 mt-1 text-sm">
        {invite.is_self
          ? 'Share it with friends. You’ll see here how many open it and join.'
          : 'Invites are for new members, but you can share your own.'}
      </p>
      <Button asChild size="lg" className="mt-4">
        <Link href="/invite">{invite.is_self ? 'Open your invites' : 'Invite your friends'}</Link>
      </Button>
    </div>
  )
}

function UnavailableInvite({
  invite,
  viewer,
}: {
  invite: Exclude<InviteLookup, { status: 'ok' }>
  viewer: ViewerState
}) {
  const busy = invite.status === 'rate_limited' || invite.status === 'unavailable'
  const title = busy
    ? 'We couldn’t open this invite.'
    : invite.status === 'inactive'
      ? 'This invite has expired.'
      : 'This invite link doesn’t work.'
  const body = busy
    ? 'Give it a minute and refresh. Your invite is saved on this device, so you can also join now and it still counts.'
    : `You can still join ${brand.name}. It’s free, and your profile takes a few minutes.`

  return (
    <section
      aria-labelledby="invite-heading"
      className="flex flex-col items-center text-center lg:items-start lg:text-left"
    >
      <VennMark state="waiting" className="w-36" />
      <h1 id="invite-heading" className="font-display mt-8 text-[clamp(2.5rem,9vw,4rem)] leading-[1] font-semibold">
        {title}
      </h1>
      <p className="text-ink-300 mt-4 max-w-md text-lg">{body}</p>
      <Button asChild size="xl" className="mt-8">
        {viewer ? (
          <Link href="/discover">Back to {brand.name}</Link>
        ) : (
          <Link href="/signup">
            Join {brand.name} <ArrowRight />
          </Link>
        )}
      </Button>
    </section>
  )
}

export function InviteHeroSkeleton() {
  return (
    <div className="flex flex-col items-center lg:items-start" aria-busy="true" aria-label="Loading your invite">
      <div className="h-8 w-40 rounded-full bg-white/10" />
      <div className="mt-6 flex h-40 items-center">
        <div className="size-32 rounded-full bg-white/10" />
        <div className="-ml-10 size-32 rounded-full border-[3px] border-dashed border-white/15" />
      </div>
      <div className="mt-6 h-14 w-80 max-w-full rounded-2xl bg-white/10" />
      <div className="mt-3 h-14 w-64 max-w-full rounded-2xl bg-white/10" />
      <div className="mt-6 h-5 w-96 max-w-full rounded-xl bg-white/5" />
      <div className="mt-8 h-15 w-56 rounded-full bg-white/10" />
    </div>
  )
}
