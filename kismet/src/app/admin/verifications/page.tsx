import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/viewer'
import { publicPhotoUrl } from '@/lib/photos'
import { VerificationQueue, type QueueVerification } from '@/components/admin/verification-queue'

export const metadata: Metadata = { title: 'Verification' }

type Row = Omit<QueueVerification, 'selfie_url' | 'photos'> & {
  selfie_path: string
  photos: { path: string; status: string }[]
}

export default function VerificationsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-4xl leading-none font-semibold">Verification</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Does the selfie show the same person as the profile, doing the pose? Selfies are deleted once reviewed.
      </p>
      <Suspense fallback={<div className="skeleton mt-6 h-96 rounded-3xl" />}>
        <Queue />
      </Suspense>
    </div>
  )
}

async function Queue() {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_verification_queue', { p_limit: 60 })
  if (error) throw error
  const rows = (data as unknown as Row[]) ?? []

  // Selfies and photos still in review live in private buckets: short-lived signed URLs only.
  const admin = createAdminClient()
  const reviewPaths = rows.flatMap((r) => r.photos.filter((p) => p.status !== 'approved').map((p) => p.path))
  const [selfies, review] = await Promise.all([
    rows.length
      ? admin.storage.from('verification').createSignedUrls(
          rows.map((r) => r.selfie_path),
          1800,
        )
      : Promise.resolve({ data: [] }),
    reviewPaths.length
      ? admin.storage.from('photo-review').createSignedUrls(reviewPaths, 1800)
      : Promise.resolve({ data: [] }),
  ])
  const urls = new Map<string, string>()
  for (const s of [...(selfies.data ?? []), ...(review.data ?? [])])
    if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl)

  return (
    <VerificationQueue
      initial={rows.map((r) => ({
        ...r,
        selfie_url: urls.get(r.selfie_path) ?? null,
        photos: r.photos.map((p) => ({
          status: p.status,
          url: p.status === 'approved' ? publicPhotoUrl(p.path) : (urls.get(p.path) ?? null),
        })),
      }))}
    />
  )
}
