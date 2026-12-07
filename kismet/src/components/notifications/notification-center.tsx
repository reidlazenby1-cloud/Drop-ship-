'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import {
  BadgeCheck,
  BellOff,
  CheckCheck,
  Crown,
  Gift,
  Heart,
  ImageOff,
  ImagePlus,
  MessageCircle,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { fire } from '@/lib/client/fire'
import { publicPhotoUrl } from '@/lib/photos'
import { NOTIFICATIONS_CHANGED_EVENT } from '@/components/app/realtime-listener'
import { useCounts } from '@/components/app/counts-provider'
import { Button } from '@/components/ui/button'
import { brand } from '@/config/brand'
import { tierOfPlan } from '@/config/plans'
import { cn } from '@/lib/utils'
import type { MiniCard } from '@/lib/types'
import { RelativeTime } from '@/components/ui/relative-time'
import { plural } from '@/config/referrals'

export type FeedItem = {
  id: string
  type:
    | 'match'
    | 'message'
    | 'like'
    | 'superlike'
    | 'photo_approved'
    | 'photo_rejected'
    | 'account'
    | 'premium'
    | 'verification'
    | 'referral'
    | 'safety_notice'
    | 'moderation'
  count: number
  match_id: string | null
  data: Record<string, unknown>
  created_at: string
  updated_at: string
  read: boolean
  actor: MiniCard | null
}

function describe(item: FeedItem): { title: string; body?: string; href: string } {
  const name = item.actor?.name ?? 'Someone'
  switch (item.type) {
    case 'match':
      return {
        title: `It's a match with ${name}.`,
        body: 'Send the first message while it’s hot.',
        href: `/matches/${item.match_id}`,
      }
    case 'message':
      return {
        title: item.count > 1 ? `${name} sent you ${item.count} messages` : `${name} sent you a message`,
        body: typeof item.data.preview === 'string' ? item.data.preview : undefined,
        href: `/matches/${item.match_id}`,
      }
    case 'like':
      return {
        title: item.count > 1 ? `${item.count} people liked you` : 'Someone liked you',
        body: `See who with ${brand.premiumName}, or keep swiping to find them.`,
        href: '/likes',
      }
    case 'superlike':
      return {
        title: `${name} starred you`,
        body: 'A star means they’re really interested. Like them back?',
        href: item.actor ? `/u/${item.actor.id}` : '/likes',
      }
    case 'photo_approved':
      return { title: 'Your photo is live', body: 'It passed review and shows on your profile now.', href: '/profile' }
    case 'photo_rejected':
      return {
        title: 'A photo didn’t pass review',
        body: 'It broke our photo guidelines and was removed. Add another to keep your profile strong.',
        href: '/profile/edit',
      }
    case 'account': {
      const action = item.data.action === 'ban' ? 'closed' : 'suspended'
      return {
        title: `Your account was ${action}`,
        body: 'For breaking our Community Guidelines.',
        href: '/account-status',
      }
    }
    case 'verification':
      if (item.data.status === 'approved')
        return { title: 'You’re verified', body: 'Your badge is live on your profile and in chats.', href: '/profile' }
      if (item.data.status === 'revoked')
        return {
          title: 'Your Verified badge was removed',
          body: typeof item.data.reason === 'string' ? item.data.reason : 'After a review by our team.',
          href: '/verify',
        }
      return {
        title: 'Your verification didn’t pass',
        body: `${typeof item.data.reason === 'string' ? item.data.reason : 'It didn’t pass review'}. Try again with a new pose.`,
        href: '/verify',
      }
    case 'referral': {
      // Rewards from the invite program. The inviter is never told who joined.
      const amount = typeof item.data.amount === 'number' ? item.data.amount : 0
      if (item.data.role === 'invitee') {
        const inviter = typeof item.data.name === 'string' ? item.data.name : null
        return {
          title: inviter ? `${plural(amount, 'star')}, on ${inviter}` : `${plural(amount, 'star')} to start you off`,
          body: `A welcome gift for joining with ${inviter ? `${inviter}’s` : 'a friend’s'} invite. A star puts you first in someone’s likes.`,
          href: '/discover',
        }
      }
      if (item.data.kind === 'boost') {
        return {
          title: amount === 1 ? 'You earned a boost' : `You earned ${plural(amount, 'boost')}`,
          body: 'Someone you invited just got verified. Use it to go to the front of the line for 30 minutes.',
          href: '/invite',
        }
      }
      return {
        title: `You earned ${plural(amount, 'star')}`,
        body: `Someone you invited just finished their profile. Thanks for bringing good people to ${brand.name}.`,
        href: '/invite',
      }
    }
    case 'safety_notice': {
      const name = typeof item.data.name === 'string' ? item.data.name : 'Someone you matched with'
      return {
        title: `Safety notice: ${name} was removed`,
        body: `We removed ${name} for fraud. They may have used a false identity. Never send money to anyone you met online.`,
        href: '/settings/safety#notices',
      }
    }
    case 'moderation':
      return {
        title: 'A decision about your account',
        body: typeof item.data.summary === 'string' ? item.data.summary : 'Read what we decided and why.',
        href: '/settings/safety#standing',
      }
    case 'premium':
      return tierOfPlan(typeof item.data.plan === 'string' ? item.data.plan : null) === 'select'
        ? {
            title: `Welcome to ${brand.selectName}`,
            body: 'Your likes now go to the front of the line. Ten picks a day and a weekly boost are live.',
            href: '/today',
          }
        : {
            title: `Welcome to ${brand.premiumName}`,
            body: 'See who likes you, unlimited likes, stars and more are live.',
            href: '/likes',
          }
  }
}

const ICONS = {
  match: { icon: Heart, tone: 'bg-primary text-primary-foreground' },
  message: { icon: MessageCircle, tone: 'bg-azure text-white' },
  like: { icon: Heart, tone: 'bg-heart text-white' },
  superlike: { icon: Star, tone: 'bg-gold text-ink-950' },
  photo_approved: { icon: ImagePlus, tone: 'bg-success text-white' },
  photo_rejected: { icon: ImageOff, tone: 'bg-destructive text-white' },
  account: { icon: ShieldAlert, tone: 'bg-destructive text-white' },
  premium: { icon: Crown, tone: 'bg-ink-950 text-brand-300' },
  verification: { icon: BadgeCheck, tone: 'bg-azure text-white' },
  referral: { icon: Gift, tone: 'bg-gold text-ink-950' },
  safety_notice: { icon: ShieldCheck, tone: 'bg-gold text-ink-950' },
  moderation: { icon: Scale, tone: 'bg-ink-950 text-cream' },
} as const

export function NotificationCenter({ initial }: { initial: FeedItem[] }) {
  const [items, setItems] = useState(initial)
  const [unread] = useState(() => new Set(initial.filter((i) => !i.read).map((i) => i.id)))
  const { setCounts } = useCounts()

  useEffect(() => {
    // Opening the center marks everything as seen (unread rows stay highlighted for this visit).
    fire(getSupabaseBrowser().rpc('mark_notifications_read'))
    setCounts((c) => ({ ...c, notifications: 0 }))
    const refresh = async () => {
      const { data } = await getSupabaseBrowser().rpc('get_notifications', { p_limit: 80 })
      if (data) setItems(data as unknown as FeedItem[])
    }
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh)
  }, [setCounts])

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-10 lg:px-8 lg:pt-6">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-4xl leading-none font-semibold">Notifications</h1>
        {items.length ? (
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-bold">
            <CheckCheck className="size-4" /> All caught up
          </span>
        ) : null}
      </header>

      {items.length === 0 ? (
        <div className="border-border mt-10 flex flex-col items-center rounded-[2rem] border-2 border-dashed px-6 py-12 text-center">
          <BellOff className="text-muted-foreground size-10" />
          <h2 className="font-display mt-4 text-3xl font-semibold">Nothing yet</h2>
          <p className="text-muted-foreground mt-2 max-w-sm">
            Matches, messages and likes land here. Go make some noise.
          </p>
          <Button asChild className="mt-5">
            <Link href="/discover">Discover</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-1">
          {items.map((item, i) => {
            const copy = describe(item)
            const { icon: Icon, tone } = ICONS[item.type]
            const isNew = unread.has(item.id)
            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 12) * 0.025 }}
              >
                <Link
                  href={copy.href}
                  className={cn(
                    'hover:bg-foreground/5 flex items-start gap-3 rounded-2xl p-3 transition',
                    isNew && 'bg-primary/8',
                  )}
                >
                  <span className="relative shrink-0">
                    {item.actor?.thumb_path ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={publicPhotoUrl(item.actor.thumb_path) ?? ''}
                        alt=""
                        className="bg-muted size-12 rounded-full object-cover"
                      />
                    ) : (
                      <span className={cn('flex size-12 items-center justify-center rounded-full', tone)}>
                        <Icon className="size-5" />
                      </span>
                    )}
                    {item.actor?.thumb_path ? (
                      <span
                        className={cn(
                          'border-background absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border-2',
                          tone,
                        )}
                      >
                        <Icon className="size-3" />
                      </span>
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className={cn('text-[15px] leading-snug', isNew ? 'font-extrabold' : 'font-semibold')}>
                        {copy.title}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                        <RelativeTime date={item.updated_at} />
                      </span>
                    </span>
                    {copy.body ? (
                      <span className="text-muted-foreground mt-0.5 line-clamp-2 block text-sm">{copy.body}</span>
                    ) : null}
                  </span>
                  {isNew ? <span className="bg-primary mt-2 size-2.5 shrink-0 rounded-full" aria-label="New" /> : null}
                </Link>
              </motion.li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
