import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getEntitlements } from '@/lib/data/app'
import { SettingsView } from '@/components/me/settings-view'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
  return (
    <Reveal
      fallback={
        <div className="mx-auto max-w-2xl p-4">
          <div className="skeleton h-10 w-40" />
          <div className="skeleton mt-6 h-96 rounded-3xl" />
        </div>
      }
    >
      <SettingsLoader />
    </Reveal>
  )
}

async function SettingsLoader() {
  const viewer = await requireMember('/settings')
  const supabase = await createClient()
  const [entitlements, { data: lifecycle }] = await Promise.all([
    getEntitlements(supabase),
    supabase
      .from('lifecycle_preferences')
      .select('likes_digest, reminders, picks_push, winback_email')
      .eq('user_id', viewer.id)
      .maybeSingle(),
  ])
  const p = viewer.profile
  return (
    <SettingsView
      userId={viewer.id}
      email={viewer.email}
      paused={p.status === 'paused'}
      emailOnMatch={p.email_on_match}
      emailOnMessage={p.email_on_message}
      pushOnMatch={p.push_on_match}
      pushOnMessage={p.push_on_message}
      pushOnLike={p.push_on_like}
      reminders={{
        likesDigest: lifecycle?.likes_digest ?? true,
        reminders: lifecycle?.reminders ?? true,
        picksPush: lifecycle?.picks_push ?? true,
        winback: lifecycle?.winback_email ?? true,
      }}
      unit={p.distance_unit === 'km' ? 'km' : 'mi'}
      premium={entitlements.premium}
      tier={entitlements.tier}
      subscription={entitlements.subscription}
    />
  )
}
