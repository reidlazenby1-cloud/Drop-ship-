'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BadgeCheck,
  BarChart3,
  FlaskConical,
  Flag,
  Gift,
  Images,
  Settings2,
  ShieldAlert,
  TrendingUp,
  Users,
  ArrowLeft,
} from 'lucide-react'
import { LogoMark } from '@/components/brand/logo'
import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

const ITEMS = [
  { href: '/admin', label: 'Overview', icon: BarChart3 },
  { href: '/admin/growth', label: 'Growth', icon: TrendingUp },
  { href: '/admin/experiments', label: 'Experiments', icon: FlaskConical },
  { href: '/admin/reports', label: 'Reports', icon: Flag },
  { href: '/admin/risk', label: 'Risk', icon: ShieldAlert },
  { href: '/admin/photos', label: 'Photo review', icon: Images },
  { href: '/admin/verifications', label: 'Verification', icon: BadgeCheck },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/referrals', label: 'Referrals', icon: Gift },
  { href: '/admin/settings', label: 'Settings', icon: Settings2 },
]

export function AdminNav() {
  return <AdminNavView pathname={usePathname()} />
}

export function AdminNavFallback() {
  return <AdminNavView pathname={null} />
}

function AdminNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Admin"
      className="border-border flex gap-1 overflow-x-auto border-b px-3 py-2 lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:flex-col lg:border-r lg:border-b-0 lg:px-4 lg:py-6"
    >
      <Link href="/admin" className="mb-6 hidden items-center gap-2 px-3 lg:flex">
        <LogoMark />
        <span className="font-display text-xl font-semibold">{brand.name} HQ</span>
      </Link>
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname ? (href === '/admin' ? pathname === href : pathname.startsWith(href)) : false
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold transition-colors',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground',
            )}
          >
            <Icon className="size-4" /> {label}
          </Link>
        )
      })}
      <Link
        href="/discover"
        className="text-muted-foreground hover:text-foreground flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold lg:mt-auto"
      >
        <ArrowLeft className="size-4" /> Back to app
      </Link>
    </nav>
  )
}
