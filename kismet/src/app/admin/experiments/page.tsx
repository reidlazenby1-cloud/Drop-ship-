import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { ExperimentsManager } from '@/components/admin/experiments-manager'
import type { Experiment } from '@/lib/analytics/growth'

export const metadata: Metadata = { title: 'Experiments' }

export default function AdminExperimentsPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-4xl leading-none font-semibold">Experiments</h1>
      <p className="text-muted-foreground mt-1 max-w-3xl text-sm">
        Server-side A/B tests. Each member always lands in the same variant (a hash of the experiment name and their
        id), and their first exposure is logged. Paused and draft experiments serve the current experience. Changes are
        audit-logged.
      </p>
      <div className="mt-6">
        <Suspense fallback={<div className="skeleton h-96 rounded-3xl" />}>
          <Experiments />
        </Suspense>
      </div>
    </div>
  )
}

async function Experiments() {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_experiments')
  if (error) throw error
  return <ExperimentsManager experiments={data as unknown as Experiment[]} />
}
