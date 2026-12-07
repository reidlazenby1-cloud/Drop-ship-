import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/viewer'
import { publicPhotoUrl } from '@/lib/photos'
import { Badge } from '@/components/ui/misc'
import { RelativeTime } from '@/components/ui/relative-time'
import { UserActions } from '@/components/admin/user-actions'
import { MemberReferrals } from '@/components/invite/admin-referrals'
import { REPORT_REASON_LABEL as REASON_LABEL } from '@/config/reports'
import { brand } from '@/config/brand'

export const metadata: Metadata = { title: 'Member' }

type Detail = {
  profile: Record<string, unknown> & {
    id: string
    display_name: string | null
    status: string
    status_reason: string | null
    role: string
    is_demo: boolean
    city_label: string | null
    birthdate: string | null
    created_at: string
    last_active_at: string
    hidden_pending_review: boolean
    premium_comp_until: string | null
    suspended_until: string | null
    verified_at: string | null
  }
  email: string
  email_confirmed_at: string | null
  last_sign_in_at: string | null
  age: number | null
  premium: boolean
  subscription: { status: string; plan: string; current_period_end: string } | null
  photos: { id: string; path: string; thumb_path: string; status: string; position: number }[]
  prompts: { prompt: string; answer: string }[]
  reports_against: { id: string; reason: string; details: string | null; status: string; created_at: string }[]
  reports_filed: number
  stats: Record<string, number>
  actions: { id: string; action: string; created_at: string; details: Record<string, unknown> }[]
}

export default function UserDetailPage(props: PageProps<'/admin/users/[id]'>) {
  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/admin/users"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm font-bold"
      >
        <ArrowLeft className="size-4" /> Users
      </Link>
      <Suspense fallback={<div className="skeleton mt-6 h-96 rounded-3xl" />}>
        <Detail params={props.params} />
      </Suspense>
    </div>
  )
}

async function Detail({ params }: { params: PageProps<'/admin/users/[id]'>['params'] }) {
  await requireAdmin()
  const { id } = await params
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_get_user', { p_user: id })
  if (error) throw error
  const user = data as unknown as Detail | null
  if (!user) return <p className="text-muted-foreground mt-8">No member with that id.</p>
  const p = user.profile

  const pending = user.photos.filter((ph) => ph.status !== 'approved')
  const signed = pending.length
    ? ((
        await createAdminClient()
          .storage.from('photo-review')
          .createSignedUrls(
            pending.map((ph) => ph.thumb_path),
            3600,
          )
      ).data ?? [])
    : []
  const signedMap = new Map(signed.map((s) => [s.path, s.signedUrl]))

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="grid gap-6">
        <header>
          <h1 className="font-display text-4xl leading-none font-semibold">
            {p.display_name ?? '(no name)'} <span className="text-muted-foreground">{user.age ?? ''}</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {user.email} · {p.city_label ?? 'no city'} · born {p.birthdate ?? '—'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge
              tone={
                p.status === 'active' ? 'brand' : p.status === 'banned' || p.status === 'suspended' ? 'red' : 'muted'
              }
            >
              {p.status}
            </Badge>
            {user.premium ? <Badge>{brand.premiumName}</Badge> : null}
            {p.verified_at ? <Badge tone="outline">verified</Badge> : null}
            {p.is_demo ? <Badge tone="muted">demo</Badge> : null}
            {p.hidden_pending_review ? <Badge tone="muted">hidden pending review</Badge> : null}
            {p.role === 'admin' ? <Badge tone="outline">admin</Badge> : null}
          </div>
          {p.status_reason ? <p className="mt-2 text-sm">Reason: {p.status_reason}</p> : null}
          {p.suspended_until ? (
            <p className="text-muted-foreground text-sm">
              Suspended until {new Date(p.suspended_until).toLocaleString()}
            </p>
          ) : null}
        </header>

        <section>
          <h2 className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">Photos</h2>
          <div className="flex flex-wrap gap-2">
            {user.photos.map((ph) => (
              <figure key={ph.id} className="w-28">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={(ph.status === 'approved' ? publicPhotoUrl(ph.thumb_path) : signedMap.get(ph.thumb_path)) ?? ''}
                  alt=""
                  className="bg-muted aspect-[4/5] w-full rounded-2xl object-cover"
                />
                <figcaption className="text-muted-foreground mt-1 text-xs">{ph.status}</figcaption>
              </figure>
            ))}
            {user.photos.length === 0 ? <p className="text-muted-foreground text-sm">No photos.</p> : null}
          </div>
        </section>

        <section>
          <h2 className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">Prompts</h2>
          <ul className="grid gap-2">
            {user.prompts.map((pr) => (
              <li key={pr.prompt} className="bg-muted rounded-2xl p-3 text-sm">
                <span className="text-muted-foreground block text-xs font-bold">{pr.prompt}</span>
                {pr.answer}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">
            Reports against ({user.reports_against.length}) · filed {user.reports_filed}
          </h2>
          <ul className="grid gap-2">
            {user.reports_against.map((r) => (
              <li key={r.id} className="border-border rounded-2xl border p-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-bold">{REASON_LABEL[r.reason] ?? r.reason}</span>
                  <span className="text-muted-foreground text-xs">
                    {r.status} · <RelativeTime date={r.created_at} suffix=" ago" />
                  </span>
                </div>
                {r.details ? <p className="text-muted-foreground mt-1">{r.details}</p> : null}
              </li>
            ))}
          </ul>
        </section>

        <Suspense fallback={<div className="skeleton h-40 rounded-3xl" />}>
          <MemberReferrals userId={p.id} />
        </Suspense>

        <section>
          <h2 className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">Audit log</h2>
          <ul className="grid gap-1 text-sm">
            {user.actions.map((a) => (
              <li key={a.id} className="border-border flex justify-between gap-2 border-b py-1.5">
                <span className="font-semibold">{a.action}</span>
                <span className="text-muted-foreground text-xs">
                  <RelativeTime date={a.created_at} suffix=" ago" />
                </span>
              </li>
            ))}
            {user.actions.length === 0 ? <li className="text-muted-foreground">No staff actions yet.</li> : null}
          </ul>
        </section>
      </div>

      <aside className="grid content-start gap-4">
        <div className="border-border bg-card rounded-3xl border p-4 text-sm">
          <dl className="grid grid-cols-2 gap-y-2">
            {Object.entries(user.stats).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k.replace(/_/g, ' ')}</dt>
                <dd className="text-right font-bold tabular-nums">{v}</dd>
              </div>
            ))}
            <dt className="text-muted-foreground">joined</dt>
            <dd className="text-right">
              <RelativeTime date={p.created_at} suffix=" ago" />
            </dd>
            <dt className="text-muted-foreground">last sign-in</dt>
            <dd className="text-right">
              {user.last_sign_in_at ? <RelativeTime date={user.last_sign_in_at} suffix=" ago" /> : '—'}
            </dd>
          </dl>
        </div>
        <UserActions
          userId={p.id}
          status={p.status}
          hidden={p.hidden_pending_review}
          premiumCompUntil={p.premium_comp_until}
          verified={Boolean(p.verified_at)}
        />
      </aside>
    </div>
  )
}
