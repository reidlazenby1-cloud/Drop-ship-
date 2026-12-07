/**
 * Web push helpers shared by the dispatcher and tests: which endpoints we deliver to, and what each
 * notification says on the lock screen.
 */

/** Push services we deliver to. Mirrors private.valid_push_endpoint in the database. */
const PUSH_HOST =
  /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/

/**
 * The dispatcher POSTs to the endpoint, so only real push services are allowed (no arbitrary URLs from
 * members). `allowLocal` admits localhost endpoints (a mock push service) for local testing; never in production.
 */
export function isAllowedPushEndpoint(endpoint: unknown, { allowLocal = false } = {}): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 1024) return false
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return false
  }
  if (url.username || url.password) return false
  if (allowLocal && ['http:', 'https:'].includes(url.protocol) && ['127.0.0.1', 'localhost'].includes(url.hostname)) {
    return true
  }
  return url.protocol === 'https:' && url.port === '' && PUSH_HOST.test(url.hostname) && url.pathname.length > 1
}

export type PushType = 'match' | 'message' | 'like' | 'superlike'

export type ClaimedPush = {
  id: string
  type: PushType | string
  count: number
  match_id: string | null
  read: boolean
  stale: boolean
  preview: string | null
  recipient_id: string
  recipient_status: string
  wants_push: boolean
  actor_id: string | null
  actor_name: string | null
  actor_thumb_path: string | null
  blocked: boolean
  badge: number
  subscriptions: { endpoint: string; p256dh: string; auth: string }[]
}

/** What the service worker receives (public/sw.js reads these fields). */
export type PushPayload = {
  type: PushType
  title: string
  body: string
  url: string
  /** Notifications with the same tag replace each other on the device (one per chat). */
  tag: string
  icon: string | null
  /** Unread count for the app icon badge. */
  badge: number
}

/** Reasons a claimed notification is not sent; null means send it. */
export function skipReason(item: ClaimedPush): string | null {
  if (item.read) return 'read'
  if (item.stale) return 'stale'
  if (!item.wants_push) return 'opted_out'
  if (item.blocked) return 'blocked'
  if (!['active', 'paused'].includes(item.recipient_status)) return 'inactive'
  if (item.subscriptions.length === 0) return 'no_devices'
  if (!['match', 'message', 'like', 'superlike'].includes(item.type)) return 'unsupported'
  if ((item.type === 'match' || item.type === 'message') && !item.match_id) return 'no_match'
  return null
}

function clip(text: string, max: number) {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

/**
 * Lock-screen copy. Matches the in-app notification center, and never reveals who liked you
 * (that stays a premium perk). Stars do name the sender, as they do in the app.
 */
export function buildPushPayload(
  item: ClaimedPush,
  opts: { premiumName: string; photoUrl: (path: string | null) => string | null },
): PushPayload | null {
  const name = item.actor_name ?? 'Someone'
  const icon = opts.photoUrl(item.actor_thumb_path)
  const badge = Math.max(0, Math.min(99, Math.floor(item.badge || 0)))
  switch (item.type) {
    case 'match':
      return {
        type: 'match',
        title: `It's a match with ${name}.`,
        body: 'Send the first message while it’s hot.',
        url: `/matches/${item.match_id}`,
        tag: `match-${item.match_id}`,
        icon,
        badge,
      }
    case 'message':
      return {
        type: 'message',
        title: item.count > 1 ? `${name} (${item.count} new)` : name,
        body: item.preview ? clip(item.preview, 140) : 'Sent you a message',
        url: `/matches/${item.match_id}`,
        tag: `chat-${item.match_id}`,
        icon,
        badge,
      }
    case 'like':
      return {
        type: 'like',
        title: item.count > 1 ? `${item.count} people liked you` : 'Someone liked you',
        body: `See who with ${opts.premiumName}, or keep swiping to find them.`,
        url: '/likes',
        tag: 'likes',
        icon: null,
        badge,
      }
    case 'superlike':
      return {
        type: 'superlike',
        title: `${name} starred you`,
        body: 'A star means they’re really interested. Like them back?',
        url: item.actor_id ? `/u/${item.actor_id}` : '/likes',
        tag: `star-${item.id}`,
        icon,
        badge,
      }
    default:
      return null
  }
}

/** Delivery hints for push services: chats are urgent and go stale fast; likes can wait. */
export function deliveryOptions(type: PushType): { TTL: number; urgency: 'high' | 'normal' } {
  if (type === 'message') return { TTL: 60 * 60 * 6, urgency: 'high' }
  if (type === 'match') return { TTL: 60 * 60 * 24, urgency: 'high' }
  return { TTL: 60 * 60 * 24, urgency: 'normal' }
}
