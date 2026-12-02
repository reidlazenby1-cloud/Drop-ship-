import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/viewer'
import { PhotoQueue, type QueuePhoto } from '@/components/admin/photo-queue'

export const metadata: Metadata = { title: 'Photo review' }

export default function PhotosPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-5xl leading-none font-black uppercase">Photo review</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        New photos stay private until approved. Auto-approve can be switched on in Settings.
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
  const { data, error } = await supabase.rpc('admin_photo_queue', { p_limit: 120 })
  if (error) throw error
  const rows = (data as unknown as (Omit<QueuePhoto, 'url'> & { path: string })[]) ?? []
  const signed = rows.length
    ? ((
        await createAdminClient()
          .storage.from('photo-review')
          .createSignedUrls(
            rows.map((r) => r.path),
            3600,
          )
      ).data ?? [])
    : []
  const urls = new Map(signed.map((s) => [s.path, s.signedUrl]))
  return <PhotoQueue initial={rows.map((r) => ({ ...r, url: urls.get(r.path) ?? null }))} />
}
