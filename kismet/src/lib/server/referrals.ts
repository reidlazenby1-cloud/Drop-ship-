import 'server-only'
import { cache } from 'react'
import { createHmac } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { getClientIp, hashForBucket } from '@/lib/auth/request'
import { optionalServerEnv } from '@/lib/env'
import { INVITE_COOKIE } from '@/lib/cookies'
import { normalizeInviteCode, type ReferralRules } from '@/config/referrals'

export type InviteLookup =
  | { status: 'ok'; name: string; photo: string | null; verified: boolean; is_self: boolean; rules: ReferralRules }
  | { status: 'invalid' | 'inactive' | 'rate_limited' | 'unavailable' }

/** Link previews and crawlers fetch invite pages too; they shouldn't count as someone opening the link. */
const NOT_A_PERSON =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|slack|discord|telegram|embedly|quora|pinterest|vkshare|skype|iframely|outbrain|nuzzel|bitly|linkedin/i

/** A keyed hash of address + browser: enough to count a browser once, useless for finding anyone. */
function visitorHash(ip: string, userAgent: string) {
  const value = `${ip}|${userAgent}`
  const secret = optionalServerEnv('APP_SECRET')
  return secret
    ? createHmac('sha256', secret).update(`invite-visit:${value}`).digest('hex').slice(0, 32)
    : hashForBucket(`invite-visit:${value}`)
}

/**
 * Who sent this invite, for the public invite page and its metadata (memoized per request, so the lookup,
 * its rate limit and the open count run once). Rate limited per network address in the database.
 */
export const lookupInvite = cache(async (rawCode: string, viewerId: string | null): Promise<InviteLookup> => {
  const code = normalizeInviteCode(rawCode)
  if (!code) return { status: 'invalid' }
  try {
    const h = await headers()
    const ip = await getClientIp()
    const userAgent = h.get('user-agent') ?? ''
    const isPerson = userAgent.length > 0 && !NOT_A_PERSON.test(userAgent)
    const { data, error } = await createAdminClient().rpc('lookup_invite', {
      p_code: code,
      p_client: hashForBucket(`invite:${ip}`),
      p_visitor: isPerson ? visitorHash(ip, userAgent) : undefined,
      p_viewer: viewerId ?? undefined,
    })
    if (error) throw error
    return data as unknown as InviteLookup
  } catch (error) {
    console.error('[referrals] invite lookup failed', error)
    return { status: 'unavailable' }
  }
})

export type AttachResult =
  | 'attached'
  | 'already_referred'
  | 'too_late'
  | 'invalid_code'
  | 'self'
  | 'inviter_inactive'
  | 'rate_limited'
  | 'no_account'

/**
 * Attaches the invite code from the httpOnly cookie to the signed-in account, then clears the cookie. The
 * database decides whether it counts (new accounts only, one referrer, never yourself). Only callable where
 * cookies can be written: Server Functions and Route Handlers. Never throws: signing in must not depend on it.
 */
export async function claimPendingInvite(userId: string): Promise<AttachResult | null> {
  const store = await cookies()
  const raw = store.get(INVITE_COOKIE)?.value
  if (!raw) return null
  const code = normalizeInviteCode(raw)
  if (!code) {
    store.delete(INVITE_COOKIE)
    return 'invalid_code'
  }
  try {
    const { data, error } = await createAdminClient().rpc('attach_referral', { p_invitee: userId, p_code: code })
    if (error) throw error
    const result = data as AttachResult
    // A rate-limited attempt keeps the cookie for a later sign-in; every other answer is final.
    if (result !== 'rate_limited') store.delete(INVITE_COOKIE)
    return result
  } catch (error) {
    console.error('[referrals] attaching the invite failed', error)
    return null
  }
}
