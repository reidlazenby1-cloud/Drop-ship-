import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AdminNav, AdminNavFallback } from '@/components/admin/admin-nav'
import { brand } from '@/config/brand'

export const metadata: Metadata = {
  title: { default: 'Admin', template: `%s · ${brand.name} HQ` },
  robots: { index: false, follow: false },
}

/** Chrome only. Every admin page checks the admin role itself (requireAdmin) and every admin RPC re-checks in SQL. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:flex">
      <Suspense fallback={<AdminNavFallback />}>
        <AdminNav />
      </Suspense>
      <div className="min-w-0 flex-1 px-4 pt-6 pb-16 lg:px-10">{children}</div>
    </div>
  )
}
