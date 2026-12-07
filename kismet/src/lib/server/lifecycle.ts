import 'server-only'
import { brand, SITE_URL } from '@/config/brand'
import { layout } from '@/lib/server/email'
import type { PushTarget } from '@/lib/server/push'
import type { EmailKind } from '@/lib/server/tokens'

/**
 * Lifecycle notifications: what the evening likes roundup, "your turn" reminders, the morning picks push
 * and catch-up emails say. Who gets what, when and on which channel is decided in the database
 * (public.claim_lifecycle_sends, supabase/migrations/20261206000400_lifecycle.sql); this module only
 * turns a claimed send into words. See docs/LIFECYCLE.md.
 */

export type LifecycleKind = 'likes_digest' | 'your_turn' | 'picks' | 'winback'

export type LikesDigestData = { likes: number; stars: number; since: string }
export type YourTurnData = { match_id: string; other_id: string; waiting_hours: number }
export type WinbackData = { step: number; days_away: number; likes: number; new_nearby: number; unread_chats: number }

type ClaimedBase = {
  id: string
  user_id: string
  channel: 'push' | 'email'
  name: string | null
  /** Only set when the send goes by email. */
  email: string | null
  tier: 'free' | 'plus' | 'select' | string
  city: string | null
  local_date: string
  /** Likes roundup for Plus and Select: up to three first names, stars first. */
  names: string[] | null
  /** "Your turn": the match who is waiting. */
  other_name: string | null
  other_thumb_path: string | null
  /** Push only: unread count for the app icon, and the member's devices. */
  badge: number | null
  subscriptions: PushTarget[] | null
}

/** One row of public.claim_lifecycle_sends(). */
export type ClaimedLifecycle =
  | (ClaimedBase & { kind: 'likes_digest'; data: LikesDigestData })
  | (ClaimedBase & { kind: 'your_turn'; data: YourTurnData })
  | (ClaimedBase & { kind: 'picks'; data: Record<string, never> })
  | (ClaimedBase & { kind: 'winback'; data: WinbackData })

/** What the service worker receives (public/sw.js reads title, body, url, tag, icon and badge). */
export type LifecyclePushPayload = {
  type: Exclude<LifecycleKind, 'winback'>
  title: string
  body: string
  url: string
  tag: string
  icon: string | null
  badge: number
}

export type LifecycleEmail = { subject: string; html: string; text: string }

type Options = { photoUrl: (path: string | null) => string | null }

/** The settings switch each email's one-click unsubscribe turns off. */
export const UNSUBSCRIBE_KIND = {
  likes_digest: 'likes_digest',
  your_turn: 'reminders',
  winback: 'winback',
} as const satisfies Record<Exclude<LifecycleKind, 'picks'>, EmailKind>

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Counts of new people are capped in the database; show the cap as "100+". */
const upTo = (n: number, cap = 100) => (n >= cap ? `${cap}+` : String(n))

/** "a, b and c" */
function sentence(parts: string[]) {
  if (parts.length <= 1) return parts[0] ?? ''
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

/** "Maya", "Maya and Jo", "Maya, Jo and Sam", "Maya, Jo, Sam and 2 others". */
export function listNames(names: string[], total: number): string {
  const shown = names.filter((n) => n.trim().length > 0).slice(0, 3)
  if (shown.length === 0) return ''
  const others = Math.max(0, total - shown.length)
  return sentence(others > 0 ? [...shown, count(others, 'other', 'others')] : shown)
}

// ── Likes roundup ────────────────────────────────────────────────────────────────────────────────

/**
 * Free members get an honest teaser: how many, never who (that's what Plus unlocks). Stars are the
 * exception the app already makes: they always show who sent them. Plus and Select see up to three names.
 */
function likesCopy(item: Extract<ClaimedLifecycle, { kind: 'likes_digest' }>) {
  const total = Math.max(1, item.data.likes)
  const stars = Math.min(total, Math.max(0, item.data.stars))
  const names = item.tier !== 'free' ? listNames(item.names ?? [], total) : ''

  if (names) {
    const title = `${names} liked you`
    return {
      title,
      pushBody: 'Like them back and it’s a match.',
      emailBody: `${total === 1 ? 'They’re' : 'They’re all'} at the top of your Likes. Like them back and it’s a match.`,
    }
  }

  if (stars === total) {
    return {
      title: total === 1 ? 'Someone starred you' : `${total} people starred you`,
      pushBody: 'Stars always show who sent them. Open Likes to see.',
      emailBody: `A star means they’re really interested, and stars always show who sent them, so you can see ${total === 1 ? 'who it is' : 'who they are'} in your Likes right now.`,
    }
  }

  const title = total === 1 ? 'Someone new liked you' : `${total} new people liked you`
  const starLine = stars > 0 ? `, including ${count(stars, 'star', 'stars')} you can see right away` : ''
  return {
    title,
    pushBody:
      stars > 0
        ? `Including ${count(stars, 'star', 'stars')} you can see now. See everyone with ${brand.premiumName}.`
        : `See who with ${brand.premiumName}, or keep swiping to find them.`,
    emailBody:
      item.tier !== 'free'
        ? `They’re waiting in your Likes${starLine}. Like them back and it’s a match.`
        : `They’re waiting in your Likes${starLine}. Keep swiping and you may meet them in your deck, or see everyone at once with ${brand.premiumName}.`,
  }
}

// ── Your turn ────────────────────────────────────────────────────────────────────────────────────

function yourTurnCopy(item: Extract<ClaimedLifecycle, { kind: 'your_turn' }>) {
  const other = item.other_name?.trim() || 'Your match'
  const waited = item.data.waiting_hours >= 48 ? 'two days' : 'a day'
  return {
    other,
    title: `${other} is waiting on your reply`,
    pushTitle: `Your turn with ${other}`,
    pushBody: `${other} is waiting on your reply. Pick up where you left off.`,
    emailBody: `It’s been ${waited} since ${other}’s last message. A quick reply keeps things going, even if it’s just to say you’re busy this week. For your privacy we never include message text in emails.`,
  }
}

// ── Catch-up (win-back) ──────────────────────────────────────────────────────────────────────────

function winbackCopy(item: Extract<ClaimedLifecycle, { kind: 'winback' }>) {
  const { likes, new_nearby: nearby, unread_chats: chats, step } = item.data
  const place = item.city ? `near ${item.city}` : 'near you'

  const facts: string[] = []
  if (chats > 0) facts.push(`${count(chats, 'match is', 'matches are')} waiting on your reply`)
  if (likes > 0) facts.push(`${count(likes, 'person', 'people')} liked you`)
  if (nearby > 0) facts.push(`${upTo(nearby)} new ${nearby === 1 ? 'person' : 'people'} joined ${place}`)

  let title: string
  let cta: string
  let path: string
  if (chats > 0) {
    title = chats === 1 ? 'A match is waiting on your reply' : `${chats} matches are waiting on your reply`
    cta = 'Open your chats'
    path = '/matches'
  } else if (likes > 0) {
    title = likes === 1 ? 'Someone liked you while you were away' : `${likes} people liked you while you were away`
    cta = 'See your likes'
    path = '/likes'
  } else {
    title = `${upTo(nearby)} new ${nearby === 1 ? 'person' : 'people'} ${place}`
    cta = 'See who’s new'
    path = '/discover'
  }

  const closing =
    step >= 3
      ? 'This is our last email for a while. Taking a break? Pause your profile in Settings so nobody is left waiting.'
      : step === 2
        ? likes > 0 || chats > 0
          ? 'It’s been a week. New people join every day, and the people who reached out are still waiting.'
          : 'It’s been a week, and new people join every day.'
        : 'Your profile is still live, so you haven’t missed your chance.'

  return { title, cta, path, summary: `Since your last visit, ${sentence(facts)}.`, closing }
}

// ── Builders ─────────────────────────────────────────────────────────────────────────────────────

/** Lock-screen copy for a lifecycle push. Catch-up messages are email only. */
export function lifecyclePush(item: ClaimedLifecycle, opts: Options): LifecyclePushPayload | null {
  const badge = Math.max(0, Math.min(99, Math.floor(item.badge ?? 0)))
  switch (item.kind) {
    case 'likes_digest': {
      const copy = likesCopy(item)
      // Same tag as like pushes: the roundup replaces an earlier "someone liked you" on the device.
      return {
        type: 'likes_digest',
        title: copy.title,
        body: copy.pushBody,
        url: '/likes',
        tag: 'likes',
        icon: null,
        badge,
      }
    }
    case 'your_turn': {
      const copy = yourTurnCopy(item)
      return {
        type: 'your_turn',
        title: copy.pushTitle,
        body: copy.pushBody,
        url: `/matches/${item.data.match_id}`,
        // Same tag as that chat's message pushes: one notification per conversation.
        tag: `chat-${item.data.match_id}`,
        icon: opts.photoUrl(item.other_thumb_path),
        badge,
      }
    }
    case 'picks':
      return {
        type: 'picks',
        title: 'Today’s picks are ready',
        body: `Your strongest ${brand.signatureFeature} matches for today, with the reasons you fit.`,
        url: '/today',
        tag: 'picks',
        icon: null,
        badge,
      }
    default:
      return null
  }
}

/** Lifecycle pushes are never urgent, and each goes stale before the next one would come. */
export function lifecycleDeliveryOptions(kind: LifecycleKind): { TTL: number; urgency: 'normal' } {
  const hours = kind === 'picks' ? 3 : kind === 'likes_digest' ? 4 : 6
  return { TTL: hours * 60 * 60, urgency: 'normal' }
}

/** Email for a lifecycle send. Picks are push only. */
export function lifecycleEmail(
  item: ClaimedLifecycle,
  opts: Options & { unsubscribeUrl: string },
): LifecycleEmail | null {
  const unsubscribeUrl = opts.unsubscribeUrl
  switch (item.kind) {
    case 'likes_digest': {
      const copy = likesCopy(item)
      const url = `${SITE_URL}/likes`
      return {
        subject: copy.title,
        html: layout({
          preheader: copy.pushBody,
          heading: copy.title,
          body: copy.emailBody,
          cta: 'See your likes',
          ctaUrl: url,
          unsubscribeUrl,
          reason: 'you have the daily likes roundup turned on',
        }),
        text: `${copy.title}\n\n${copy.emailBody}\n\nSee your likes: ${url}\n\nTurn off the daily likes roundup: ${unsubscribeUrl}`,
      }
    }
    case 'your_turn': {
      const copy = yourTurnCopy(item)
      const url = `${SITE_URL}/matches/${item.data.match_id}`
      return {
        subject: `Your turn: ${copy.title}`,
        html: layout({
          preheader: copy.pushBody,
          heading: copy.title,
          body: copy.emailBody,
          cta: `Reply to ${copy.other}`,
          ctaUrl: url,
          imageUrl: opts.photoUrl(item.other_thumb_path),
          unsubscribeUrl,
          reason: 'you have your-turn reminders turned on',
        }),
        text: `${copy.title}\n\n${copy.emailBody}\n\nReply on ${brand.name}: ${url}\n\nTurn off your-turn reminders: ${unsubscribeUrl}`,
      }
    }
    case 'winback': {
      const copy = winbackCopy(item)
      const url = `${SITE_URL}${copy.path}`
      const body = `${copy.summary} ${copy.closing}`
      return {
        subject: copy.title,
        html: layout({
          preheader: copy.summary,
          heading: copy.title,
          body,
          cta: copy.cta,
          ctaUrl: url,
          unsubscribeUrl,
          reason: 'you have catch-up emails turned on',
        }),
        text: `${copy.title}\n\n${body}\n\n${copy.cta}: ${url}\n\nTurn off catch-up emails: ${unsubscribeUrl}`,
      }
    }
    default:
      return null
  }
}
