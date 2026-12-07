'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Check, Copy, ExternalLink, Gift, Rocket, Share2, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/misc'
import { Switch } from '@/components/ui/switch'
import { NotificationBell } from '@/components/app/nav'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { haptic, springs, stagger } from '@/lib/motion'
import { plural, rewardSummary } from '@/config/referrals'
import { brand } from '@/config/brand'
import type { MyInvite } from '@/components/invite/types'

const subscribeNoop = () => () => {}

/** Web Share is only known in the browser; render the copy button on the server and swap after hydration. */
function useCanShare() {
  return useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    () => false,
  )
}

export function InviteView({
  initial,
  link,
  hasPhoto,
}: {
  initial: MyInvite
  link: string
  /** Whether the member has an approved photo to show on their invite page. */
  hasPhoto: boolean
}) {
  const { rules, progress, earned } = initial
  const [showPhoto, setShowPhoto] = useState(initial.show_photo)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const canShare = useCanShare()

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2200)
    return () => clearTimeout(t)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      haptic(10)
      toast.success('Link copied. Paste it anywhere.')
    } catch {
      inputRef.current?.focus()
      inputRef.current?.select()
      toast('Your link is selected. Copy it from there.')
    }
  }

  const share = async () => {
    if (canShare) {
      try {
        await navigator.share({
          title: `Join me on ${brand.name}`,
          text: `I'm on ${brand.name}, the dating app that shows what someone is looking for before you match. Join with my invite and get ${plural(rules.invitee_stars, 'free star')}.`,
          url: link,
        })
        return
      } catch (error) {
        // Closing the share sheet is a choice, not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    await copy()
  }

  const togglePhoto = async (value: boolean) => {
    setShowPhoto(value)
    const { error } = await getSupabaseBrowser().rpc('set_invite_photo', { p_show: value })
    if (error) {
      setShowPhoto(!value)
      toast.error(friendlyError(error))
    } else {
      toast.success(value ? 'Your photo shows on your invite.' : 'Only your first name shows now.')
    }
  }

  const resets = new Date(initial.month_resets_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const stats = [
    { label: 'Opened your link', value: progress.opened },
    { label: 'Joined', value: progress.joined },
    { label: 'Rewarded', value: progress.rewarded },
  ]

  return (
    <div className="relative mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-16 lg:px-8 lg:pt-8">
      <div aria-hidden className="today-aura pointer-events-none absolute inset-x-0 -top-24 -z-10 h-80" />
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[2.6rem] leading-[0.95] font-semibold tracking-tight sm:text-5xl">
            Invite <em className="text-brand-500 font-medium">friends</em>
          </h1>
          <p className="text-muted-foreground mt-3 max-w-md text-[15px] text-pretty">
            {brand.name} gets better with every good person near you. Bring the ones you&apos;d set up with a friend.
          </p>
        </div>
        <NotificationBell className="lg:hidden" />
      </header>

      {initial.referred_by ? (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springs.smooth}
          className="border-border bg-card mt-6 flex items-center gap-3 rounded-3xl border p-4"
          aria-label="Who invited you"
        >
          <span className="bg-gold text-ink-950 flex size-11 shrink-0 items-center justify-center rounded-2xl">
            <Gift className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block font-extrabold">
              You joined with {initial.referred_by.name ? `${initial.referred_by.name}’s` : 'a friend’s'} invite
            </span>
            {initial.referred_by.stars > 0 ? (
              <span className="text-muted-foreground block text-sm">
                {plural(initial.referred_by.stars, 'star')} added to your account. Use them on someone special.
              </span>
            ) : null}
          </span>
        </motion.section>
      ) : null}

      <section
        aria-labelledby="invite-offer"
        className="dark grain bg-ink-950 text-ink-50 relative mt-6 overflow-hidden rounded-[2rem] p-6 sm:p-8"
      >
        <div aria-hidden className="bg-brand-500/30 absolute -top-20 -right-16 size-64 rounded-full blur-3xl" />
        <div aria-hidden className="bg-gold/15 absolute -bottom-24 -left-10 size-56 rounded-full blur-3xl" />
        <p className="text-brand-300 relative flex items-center gap-2 text-xs font-extrabold tracking-[0.16em] uppercase">
          <Star className="size-4 fill-current" aria-hidden /> Give {rules.invitee_stars}, get {rules.inviter_stars}
        </p>
        <h2 id="invite-offer" className="font-display relative mt-2 text-[2.1rem] leading-[1.04] font-semibold">
          Bring a friend, and {rewardSummary(rules)}.
        </h2>
        <p className="text-ink-300 relative mt-2">
          Stars land the moment they finish their profile. When they get verified, you get{' '}
          {rules.verified_boosts === 1 ? 'a boost' : plural(rules.verified_boosts, 'boost')} too.
        </p>

        <div className="relative mt-6 flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] p-1.5 pl-4">
          <input
            ref={inputRef}
            readOnly
            value={link}
            aria-label="Your invite link"
            onFocus={(event) => event.currentTarget.select()}
            className="text-ink-100 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
          />
          <Button
            size="sm"
            variant="ghost"
            className="text-ink-50 shrink-0 hover:bg-white/10"
            onClick={copy}
            aria-label={copied ? 'Link copied' : 'Copy link'}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Button size="xl" className="relative mt-3 w-full" onClick={share}>
          {canShare ? <Share2 /> : <Copy />}
          {canShare ? 'Share your invite' : 'Copy your invite link'}
        </Button>
      </section>

      <section aria-labelledby="invite-progress" className="mt-7">
        <h2
          id="invite-progress"
          className="text-muted-foreground mb-2 px-1 text-xs font-black tracking-widest uppercase"
        >
          Your invites
        </h2>
        <div className="border-border bg-card rounded-3xl border p-4">
          <dl className="grid grid-cols-3 gap-2">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springs.smooth, delay: stagger(i, 0.05) }}
                className="bg-muted flex flex-col-reverse rounded-2xl px-3 py-3 text-center"
              >
                <dt className="text-muted-foreground mt-1 text-xs font-bold">{stat.label}</dt>
                <dd className="font-display text-4xl leading-none font-semibold tabular-nums">{stat.value}</dd>
              </motion.div>
            ))}
          </dl>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-sm font-bold">
            <span className="flex items-center gap-1.5">
              <Star className="text-gold size-4 fill-current" aria-hidden /> {plural(earned.stars, 'star')} earned
            </span>
            <span className="flex items-center gap-1.5">
              <Rocket className="text-iris size-4" aria-hidden /> {plural(earned.boosts, 'boost')} earned
            </span>
          </div>

          <div className="border-border mt-4 border-t px-1 pt-4">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold">
                {progress.this_month} of {rules.monthly_cap} rewarded invites this month
              </span>
              <span className="text-muted-foreground text-xs">Resets {resets}</span>
            </div>
            <Progress value={(progress.this_month / rules.monthly_cap) * 100} className="mt-2" />
            {progress.this_month >= rules.monthly_cap ? (
              <p className="text-muted-foreground mt-2 text-sm">
                You&apos;ve hit this month&apos;s limit. Friends can still join with your link and get their stars.
              </p>
            ) : null}
            {progress.reversed > 0 ? (
              <p className="text-muted-foreground mt-2 text-sm">
                {progress.reversed === 1
                  ? 'One invite’s rewards were taken back'
                  : `${progress.reversed} invites’ rewards were taken back`}{' '}
                after the account was closed for breaking our{' '}
                <Link href="/guidelines" className="text-link font-semibold hover:underline">
                  Community Guidelines
                </Link>
                .
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="invite-page" className="mt-7">
        <h2 id="invite-page" className="text-muted-foreground mb-2 px-1 text-xs font-black tracking-widest uppercase">
          Your invite page
        </h2>
        <div className="divide-border border-border bg-card divide-y overflow-hidden rounded-3xl border">
          <div className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="min-w-0">
              <p className="font-semibold" id="invite-photo-label">
                Show my photo
              </p>
              <p className="text-muted-foreground text-sm text-pretty">
                {!hasPhoto
                  ? 'Friends see your first name. Your photo can show once one is approved.'
                  : showPhoto
                    ? 'Friends see your first name and your cover photo.'
                    : 'Friends see your first name. Turn this on to add your cover photo.'}
              </p>
            </div>
            <Switch
              checked={showPhoto}
              disabled={!hasPhoto && !showPhoto}
              aria-labelledby="invite-photo-label"
              onCheckedChange={(value) => void togglePhoto(value)}
            />
          </div>
          <a
            href={link}
            target="_blank"
            rel="noopener"
            className="hover:bg-foreground/5 flex items-center justify-between gap-3 px-4 py-4 font-semibold"
          >
            See what your friends see
            <ExternalLink className="text-muted-foreground size-5" aria-hidden />
          </a>
        </div>
      </section>

      <section aria-labelledby="invite-terms" className="mt-7">
        <h2 id="invite-terms" className="text-muted-foreground mb-2 px-1 text-xs font-black tracking-widest uppercase">
          The fine print, in plain words
        </h2>
        <ul className="border-border bg-card grid gap-3 rounded-3xl border p-5 text-sm">
          {[
            `Your friend gets ${plural(rules.invitee_stars, 'star')} when they finish their profile. You get ${plural(rules.inviter_stars, 'star')} at the same moment, and ${rules.verified_boosts === 1 ? 'a boost' : plural(rules.verified_boosts, 'boost')} when they get verified.`,
            `They need to open your link before they sign up. We remember it on their device for ${rules.cookie_days} days.`,
            'Invites are for new people. Inviting yourself doesn’t count, and each person earns rewards once, even if they make a new account.',
            `Up to ${rules.monthly_cap} invites a month earn you rewards; the count starts over on the 1st (UTC). Friends you invite after that still get their stars.`,
            `If someone you invited is banned for breaking our Community Guidelines within ${rules.reversal_days} days of joining, we take back whatever is still unspent of that invite’s rewards. Never more, and never anything you paid for.`,
            'We never tell you who joined, only how many. Your friend sees your first name, and your photo only if you turn it on.',
            'Stars and boosts from invites don’t expire.',
          ].map((term) => (
            <li key={term} className="flex items-start gap-2.5">
              <Check className="text-brand-500 mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="text-pretty">{term}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
