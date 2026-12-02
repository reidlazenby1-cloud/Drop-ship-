import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { publicPhotoUrl } from '@/lib/photos'
import { Badge } from '@/components/ui/misc'
import { Button } from '@/components/ui/button'
import { RelativeTime } from '@/components/ui/relative-time'
import type { Database } from '@/lib/supabase/database.types'

export const metadata: Metadata = { title: 'Users' }

type Status = Database['public']['Enums']['profile_status']
const STATUSES: Status[] = ['onboarding', 'active', 'paused', 'suspended', 'banned']

type Row = {
  id: string
  display_name: string | null
  email: string
  status: Status
  role: string
  is_demo: boolean
  hidden_pending_review: boolean
  city_label: string | null
  age: number | null
  created_at: string
  last_active_at: string
  premium: boolean
  report_count: number
  open_reports: number
  thumb_path: string | null
}

export default function UsersPage(props: PageProps<'/admin/users'>) {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-5xl leading-none font-black uppercase">Users</h1>
      <Suspense fallback={<div className="skeleton mt-6 h-96 rounded-3xl" />}>
        <Users searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function Users({ searchParams }: { searchParams: PageProps<'/admin/users'>['searchParams'] }) {
  await requireAdmin()
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q : ''
  const status = STATUSES.includes(params.status as Status) ? (params.status as Status) : undefined
  const page = Math.max(1, Number(params.page ?? 1) || 1)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_search_users', {
    p_query: q || undefined,
    p_status: status,
    p_limit: 50,
    p_offset: (page - 1) * 50,
  })
  if (error) throw error
  const rows = (data as unknown as Row[]) ?? []

  return (
    <>
      <form className="mt-6 flex flex-wrap gap-2" action="/admin/users">
        <div className="relative min-w-64 flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, email or user id"
            aria-label="Search users"
            className="border-input bg-card focus-visible:border-ring h-11 w-full rounded-full border-2 pr-4 pl-9 text-sm focus-visible:outline-none"
          />
        </div>
        <select
          name="status"
          defaultValue={status ?? ''}
          aria-label="Status"
          className="border-input bg-card h-11 rounded-full border-2 px-4 text-sm"
        >
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <Button type="submit">Search</Button>
      </form>

      <div className="border-border mt-6 overflow-x-auto rounded-3xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-muted-foreground text-left text-xs tracking-wider uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">
                Member
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Reports
              </th>
              <th scope="col" className="px-4 py-3">
                Joined
              </th>
              <th scope="col" className="px-4 py-3">
                Last active
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-border hover:bg-foreground/5 border-t">
                <td className="px-4 py-3">
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3">
                    {u.thumb_path ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={publicPhotoUrl(u.thumb_path) ?? ''}
                        alt=""
                        className="bg-muted size-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="bg-muted size-10 rounded-full" />
                    )}
                    <span>
                      <span className="block font-bold">
                        {u.display_name ?? '(no name)'} {u.age ?? ''}
                        {u.is_demo ? (
                          <span className="text-muted-foreground ml-1 text-xs font-normal">demo</span>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground block text-xs">{u.email}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <Badge
                      tone={
                        u.status === 'active'
                          ? 'volt'
                          : u.status === 'banned' || u.status === 'suspended'
                            ? 'red'
                            : 'muted'
                      }
                    >
                      {u.status}
                    </Badge>
                    {u.premium ? <Badge tone="default">Max</Badge> : null}
                    {u.role === 'admin' ? <Badge tone="outline">admin</Badge> : null}
                    {u.hidden_pending_review ? <Badge tone="muted">hidden</Badge> : null}
                  </div>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {u.open_reports ? <span className="text-destructive font-bold">{u.open_reports} open</span> : null}
                  {u.open_reports ? ' / ' : ''}
                  {u.report_count}
                </td>
                <td className="text-muted-foreground px-4 py-3">
                  <RelativeTime date={u.created_at} suffix=" ago" />
                </td>
                <td className="text-muted-foreground px-4 py-3">
                  <RelativeTime date={u.last_active_at} suffix=" ago" />
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-muted-foreground px-4 py-10 text-center">
                  No members match.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-between">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={{ pathname: '/admin/users', query: { q, status: status ?? '', page: page - 1 } }}>
              Previous
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {rows.length === 50 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={{ pathname: '/admin/users', query: { q, status: status ?? '', page: page + 1 } }}>Next</Link>
          </Button>
        ) : null}
      </div>
    </>
  )
}
