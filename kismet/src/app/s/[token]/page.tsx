import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { CalendarClock, Clock, MapPin, NotebookPen, Phone, ShieldCheck } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { createAdminClient } from '@/lib/supabase/admin'
import { getClientIp, hashForBucket } from '@/lib/auth/request'
import { publicPhotoUrl } from '@/lib/photos'
import { brand } from '@/config/brand'
import { formatPlanTime, mapsUrl, SHARE_TOKEN_RE, type SharedDate } from '@/lib/safety/date-share'

// Private by design: never indexed, archived or followed, and no referrer leaves this page.
export const metadata: Metadata = {
  title: 'A shared date plan',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  referrer: 'no-referrer',
}

export default function SharedDatePage(props: PageProps<'/s/[token]'>) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-10">
      <Link href="/" aria-label={`${brand.name} home`} className="self-start">
        <Logo />
      </Link>
      <Suspense
        fallback={
          <div className="mt-8" aria-busy>
            <div className="skeleton h-10 w-3/4" />
            <div className="skeleton mt-6 aspect-[4/5] w-full rounded-[2rem]" />
          </div>
        }
      >
        <SharedDate params={props.params} />
      </Suspense>
    </main>
  )
}

async function SharedDate({ params }: { params: PageProps<'/s/[token]'>['params'] }) {
  const { token } = await params
  if (!SHARE_TOKEN_RE.test(token)) return <Unavailable title="This link doesn’t work" />

  const admin = createAdminClient()
  const ip = await getClientIp()
  const { data: allowed } = await admin.rpc('rate_limit_hit', {
    p_bucket: `share-view:${hashForBucket(ip)}`,
    p_max: 60,
    p_window_seconds: 600,
  })
  if (allowed === false) {
    return <Unavailable title="Too many tries" body="Wait a few minutes, then open the link again." />
  }

  const { data, error } = await admin.rpc('view_date_share', { p_token: token })
  if (error) throw error
  const share = data as unknown as SharedDate | null
  if (!share) return <Unavailable title="This link doesn’t work" />
  if (share.status !== 'active') {
    return share.status === 'revoked' ? (
      <Unavailable title="This plan isn’t shared anymore" body="Whoever sent it turned the link off." />
    ) : (
      <Unavailable title="This link has expired" body="Shared plans are only visible for 48 hours." />
    )
  }

  const photo = publicPhotoUrl(share.photo?.path ?? share.photo?.thumb_path)
  const expires = formatPlanTime(share.expires_at, share.time_zone)

  return (
    <article className="mt-8">
      <p className="text-muted-foreground text-sm font-bold tracking-widest uppercase">Shared with you</p>
      <h1 className="font-display mt-2 text-4xl leading-[1.05] font-semibold text-balance">
        {share.owner_name} is meeting {share.other_name}
      </h1>
      <p className="text-muted-foreground mt-3">
        {share.owner_name} met {share.other_name} on {brand.name} and wanted someone to know the plan.
      </p>

      <figure className="mt-6 overflow-hidden rounded-[2rem] shadow-xl">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt={`${share.other_name}’s first profile photo`}
            className="bg-muted aspect-[4/5] w-full object-cover"
            style={
              share.photo?.blur ? { backgroundImage: `url(${share.photo.blur})`, backgroundSize: 'cover' } : undefined
            }
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="bg-muted text-muted-foreground flex aspect-[4/5] w-full items-center justify-center text-sm">
            No photo
          </div>
        )}
        <figcaption className="sr-only">{share.other_name}</figcaption>
      </figure>

      <dl className="border-border bg-card mt-6 grid gap-4 rounded-3xl border p-5">
        <div className="flex gap-3">
          <CalendarClock className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <dt className="text-muted-foreground text-xs font-black tracking-widest uppercase">When</dt>
            <dd className="font-semibold">{formatPlanTime(share.starts_at, share.time_zone)}</dd>
          </div>
        </div>
        <div className="flex gap-3">
          <MapPin className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="min-w-0">
            <dt className="text-muted-foreground text-xs font-black tracking-widest uppercase">Where</dt>
            <dd className="font-semibold [overflow-wrap:anywhere]">
              {share.place}
              <a
                href={mapsUrl(share.place)}
                target="_blank"
                rel="noreferrer noopener"
                className="text-link ml-2 text-sm font-bold whitespace-nowrap"
              >
                Open in Maps
              </a>
            </dd>
          </div>
        </div>
        {share.notes ? (
          <div className="flex gap-3">
            <NotebookPen className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="min-w-0">
              <dt className="text-muted-foreground text-xs font-black tracking-widest uppercase">Notes</dt>
              <dd className="[overflow-wrap:anywhere] whitespace-pre-line">{share.notes}</dd>
            </div>
          </div>
        ) : null}
      </dl>

      <section className="border-gold/40 bg-gold/8 mt-6 rounded-3xl border p-5" aria-labelledby="if-worried">
        <h2 id="if-worried" className="flex items-center gap-2 font-extrabold">
          <ShieldCheck
            className="size-5 text-[color-mix(in_oklab,var(--color-gold)_70%,var(--foreground))]"
            aria-hidden
          />
          If you’re worried
        </h2>
        <ul className="text-muted-foreground mt-2 grid gap-1.5 text-sm">
          <li>Check in with {share.owner_name} first: a text or a call.</li>
          <li className="flex gap-1.5">
            <Phone className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              If you think they’re in danger, call{' '}
              <a className="text-foreground font-bold" href="tel:911">
                911
              </a>{' '}
              (or your local emergency number) and share this page.
            </span>
          </li>
          <li>
            To report something about {share.other_name}, email{' '}
            <a className="text-link font-bold" href={`mailto:${brand.safetyEmail}`}>
              {brand.safetyEmail}
            </a>
            .
          </li>
        </ul>
      </section>

      <p className="text-muted-foreground mt-6 flex items-center gap-1.5 text-xs">
        <Clock className="size-3.5" aria-hidden /> This page stops working {expires}, or sooner if {share.owner_name}{' '}
        turns it off.
      </p>
    </article>
  )
}

function Unavailable({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex flex-1 flex-col justify-center">
      <h1 className="font-display text-4xl leading-[1.05] font-semibold text-balance">{title}</h1>
      <p className="text-muted-foreground mt-4">
        {body ?? 'Check that you copied the whole link, or ask whoever sent it for a new one.'}
      </p>
      <p className="text-muted-foreground mt-6 text-sm">
        Worried about someone? If they may be in danger, call 911 (or your local emergency number).
      </p>
    </div>
  )
}
