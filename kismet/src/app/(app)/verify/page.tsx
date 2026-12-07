import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getMyPhotos } from '@/lib/data/me'
import { VerifyFlow } from '@/components/verify/verify-flow'
import type { VerificationState } from '@/lib/verification'

export const metadata: Metadata = { title: 'Get verified' }

export default function VerifyPage() {
  return (
    <Reveal
      fallback={
        <div className="mx-auto w-full max-w-xl px-4 pt-8">
          <div className="skeleton h-10 w-56 rounded-2xl" />
          <div className="skeleton mt-6 h-[28rem] rounded-[2rem]" />
        </div>
      }
    >
      <VerifyLoader />
    </Reveal>
  )
}

async function VerifyLoader() {
  const viewer = await requireMember('/verify')
  const supabase = await createClient()
  const [state, photos] = await Promise.all([supabase.rpc('get_verification'), getMyPhotos(supabase, viewer.id)])
  if (state.error) throw state.error
  return (
    <VerifyFlow
      initial={state.data as unknown as VerificationState}
      coverUrl={photos[0]?.thumbUrl ?? null}
      firstName={viewer.profile.display_name}
    />
  )
}
