/** A Share My Date link as get_my_date_shares / create_date_share return it. */
export type DateShare = {
  id: string
  match_id: string | null
  other_name: string
  starts_at: string
  time_zone: string
  place: string
  notes: string | null
  created_at: string
  expires_at: string
  revoked_at: string | null
  view_count: number
  last_viewed_at: string | null
  status: 'active' | 'expired' | 'revoked'
}

/** What /s/[token] shows (public.view_date_share). */
export type SharedDate =
  | { status: 'expired' | 'revoked' }
  | {
      status: 'active'
      owner_name: string
      other_name: string
      photo: { path: string; thumb_path: string | null; blur: string | null } | null
      starts_at: string
      time_zone: string
      place: string
      notes: string | null
      created_at: string
      expires_at: string
    }

/** Link tokens are 32 random bytes, base64url without padding. */
export const SHARE_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

function safeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return timeZone
  } catch {
    return 'UTC'
  }
}

/** "Sat, Dec 12, 7:30 PM PST", in the time zone the plan was made in. */
export function formatPlanTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: safeZone(timeZone),
    timeZoneName: 'short',
  }).format(new Date(iso))
}

/** A Date as the value of an <input type="datetime-local"> in the browser's time zone. */
export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** A Google Maps search for the place, so the friend can find it without retyping. */
export function mapsUrl(place: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
}
