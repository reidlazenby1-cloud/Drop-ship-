import { NextResponse } from 'next/server'
import { getApiUser, jsonError } from '@/lib/server/api'
import { createAdminClient } from '@/lib/supabase/admin'
import { brand } from '@/config/brand'

/** Data export (GDPR/CCPA access request): everything we hold about you, as JSON. */
export async function GET() {
  const auth = await getApiUser()
  if (!auth) return jsonError(401, 'not_authenticated')
  const { supabase, userId } = auth
  const [
    profile,
    photos,
    prompts,
    swipes,
    matches,
    messages,
    notifications,
    subscription,
    reports,
    blocks,
    devices,
    verifications,
    inviteCode,
    invitedBy,
    invitesSent,
    onboarding,
    reminders,
    decisions,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('photos').select('id, status, position, created_at').eq('user_id', userId),
    supabase.from('profile_prompts').select('prompt_id, answer, position, updated_at').eq('user_id', userId),
    supabase.from('swipes').select('target_id, action, comment, created_at').eq('swiper_id', userId),
    supabase.from('matches').select('id, created_at, last_message_at'),
    supabase.from('messages').select('match_id, kind, body, created_at, read_at').eq('sender_id', userId),
    supabase.from('notifications').select('type, count, created_at, read_at').eq('user_id', userId),
    supabase
      .from('subscriptions')
      .select('status, plan, current_period_end, created_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase.from('reports').select('reason, details, source, status, created_at').eq('reporter_id', userId),
    supabase.from('blocks').select('blocked_id, created_at').eq('blocker_id', userId),
    supabase
      .from('push_subscriptions')
      .select('user_agent, created_at, last_seen_at, last_success_at')
      .eq('user_id', userId),
    // Members have no direct access to this table; selfies themselves are deleted once reviewed.
    createAdminClient()
      .from('verifications')
      .select('pose, status, created_at, submitted_at, reviewed_at, rejection_reason')
      .eq('user_id', userId),
    supabase
      .from('referral_codes')
      .select('code, show_photo, open_count, created_at')
      .eq('user_id', userId)
      .maybeSingle(),
    // Referrals: yours as the person invited, and the outcomes of your invites (never who joined).
    createAdminClient()
      .from('referrals')
      .select('status, joined_at, qualified_at, invitee_reward_at')
      .eq('invitee_id', userId)
      .maybeSingle(),
    createAdminClient()
      .from('referrals')
      .select('status, joined_at, qualified_at, inviter_reward_at, boost_reward_at')
      .eq('inviter_id', userId),
    supabase
      .from('onboarding_progress')
      .select('step, furthest, draft, reached, created_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('lifecycle_preferences')
      .select('likes_digest, reminders, picks_push, winback_email, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    // Statements of reasons for moderation decisions about this account (never who reported it).
    createAdminClient()
      .from('moderation_statements')
      .select(
        'decision, category, summary, facts, ground, ground_detail, automated_detection, automated_decision, scope, ends_at, created_at',
      )
      .eq('user_id', userId)
      .not('visible_at', 'is', null),
  ])
  const { location: _location, prompt_terms: _terms, ...safeProfile } = profile.data ?? {}
  void _location
  void _terms
  const body = {
    exported_at: new Date().toISOString(),
    profile: safeProfile,
    photos: photos.data,
    prompts: prompts.data,
    swipes_sent: swipes.data,
    matches: matches.data,
    messages_sent: messages.data,
    notifications: notifications.data,
    subscription: subscription.data,
    reports_filed: reports.data,
    blocks: blocks.data,
    push_devices: devices.data,
    verifications: verifications.data,
    invites: { code: inviteCode.data, joined_with_invite: invitedBy.data, invites_sent: invitesSent.data },
    onboarding: onboarding.data,
    reminder_settings: reminders.data,
    moderation_decisions: decisions.data,
  }
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${brand.name.toLowerCase()}-data-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
