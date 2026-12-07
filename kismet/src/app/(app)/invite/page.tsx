import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { InviteView } from '@/components/invite/invite-view'
import type { MyInvite } from '@/components/invite/types'
import { invitePath } from '@/config/referrals'
import { SITE_URL } from '@/config/brand'

export const metadata: Metadata = { title: 'Invite friends' }

export default function InvitePage() {
  return (
    <Reveal fallback={<InviteSkeleton />}>
      <InviteLoader />
    </Reveal>
  )
}

async function InviteLoader() {
  const viewer = await requireMember('/invite')
  const supabase = await createClient()
  const [invite, cover] = await Promise.all([
    supabase.rpc('get_my_invite'),
    supabase.from('photos').select('id').eq('user_id', viewer.id).eq('status', 'approved').limit(1).maybeSingle(),
  ])
  if (invite.error) throw invite.error
  const data = invite.data as unknown as MyInvite
  return <InviteView initial={data} link={`${SITE_URL}${invitePath(data.code)}`} hasPhoto={Boolean(cover.data)} />
}

function InviteSkeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-4 lg:px-8 lg:pt-8">
      <div className="skeleton h-12 w-64 rounded-2xl" />
      <div className="skeleton mt-3 h-5 w-80 max-w-full" />
      <div className="skeleton mt-6 h-80 rounded-[2rem]" />
      <div className="skeleton mt-7 h-48 rounded-3xl" />
    </div>
  )
}
