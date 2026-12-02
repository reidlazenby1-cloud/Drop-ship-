import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { ConfigForm } from '@/components/admin/config-form'

export const metadata: Metadata = { title: 'Settings' }

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-5xl leading-none font-black uppercase">Settings</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Live product switches. Changes apply immediately and are audit-logged.
      </p>
      <Suspense fallback={<div className="skeleton mt-6 h-96 rounded-3xl" />}>
        <Config />
      </Suspense>
    </div>
  )
}

async function Config() {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.from('app_config').select('*').eq('id', 1).single()
  if (error) throw error
  return <ConfigForm initial={data} />
}
