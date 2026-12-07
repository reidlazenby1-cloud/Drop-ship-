'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'motion/react'
import { Bell, Heart, MessageCircle, Settings, Sparkles, UserRound } from 'lucide-react'
import { LogoMark } from '@/components/brand/logo'
import { VennIcon } from '@/components/brand/venn-icon'
import { useCounts } from './counts-provider'
import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'
import { springs } from '@/lib/motion'

const ITEMS = [
  { href: '/discover', label: 'Discover', icon: VennIcon, badge: null },
  { href: '/today', label: 'Today', icon: Sparkles, badge: null },
  { href: '/likes', label: 'Likes', icon: Heart, badge: 'likes' },
  { href: '/matches', label: 'Matches', icon: MessageCircle, badge: 'messages' },
  { href: '/profile', label: 'Profile', icon: UserRound, badge: null },
] as const

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function TabBar() {
  return <TabBarView pathname={usePathname()} />
}

/** Static fallback rendered into the prerendered shell (no active tab until the URL is known). */
export function TabBarFallback() {
  return <TabBarView pathname={null} />
}

function TabBarView({ pathname }: { pathname: string | null }) {
  const counts = useCounts()
  // Chats are full-screen on mobile.
  if (pathname && /^\/matches\/[^/]+/.test(pathname)) return null
  return (
    <nav
      aria-label="Main"
      className="border-border bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl lg:hidden"
    >
      <ul className="safe-bottom mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
        {ITEMS.map((item) => {
          const active = pathname ? isActive(pathname, item.href) : false
          const count = item.badge ? counts[item.badge] : 0
          const Icon = item.icon
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-bold transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="tab-pill"
                    className="bg-primary absolute inset-x-3 top-0 h-[3px] rounded-full"
                    transition={springs.snappy}
                  />
                ) : null}
                <span className="relative">
                  <Icon className={cn('size-6', active && 'fill-primary stroke-foreground')} strokeWidth={2.2} />
                  {count > 0 ? <Dot count={count} /> : null}
                </span>
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function SideNav() {
  return <SideNavView pathname={usePathname()} />
}

export function SideNavFallback() {
  return <SideNavView pathname={null} />
}

function SideNavView({ pathname }: { pathname: string | null }) {
  const counts = useCounts()
  return (
    <nav
      aria-label="Main"
      className="border-border sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r px-4 py-6 lg:flex"
    >
      <Link href="/discover" className="mb-8 flex items-center gap-2 px-3">
        <LogoMark />
        <span className="font-display text-2xl font-semibold">{brand.name}</span>
      </Link>
      <ul className="flex flex-col gap-1">
        {[
          ...ITEMS,
          { href: '/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' as const },
        ].map((item) => {
          const active = pathname ? isActive(pathname, item.href) : false
          const count = item.badge ? counts[item.badge] : 0
          const Icon = item.icon
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-bold transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground',
                )}
              >
                <Icon className="size-5" strokeWidth={2.2} />
                {item.label}
                {count > 0 ? (
                  <span className="bg-heart ml-auto rounded-full px-2 py-0.5 text-xs font-black text-white">
                    {count > 99 ? '99+' : count}
                  </span>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
      <Link
        href="/settings"
        className="text-muted-foreground hover:bg-foreground/5 hover:text-foreground mt-auto flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-bold"
      >
        <Settings className="size-5" /> Settings
      </Link>
    </nav>
  )
}

function Dot({ count }: { count: number }) {
  return (
    <span className="border-background bg-heart absolute -top-1.5 -right-2.5 flex min-w-[18px] items-center justify-center rounded-full border-2 px-1 text-[10px] leading-[14px] font-black text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function NotificationBell({ className }: { className?: string }) {
  const counts = useCounts()
  return (
    <Link
      href="/notifications"
      aria-label={counts.notifications ? `Notifications, ${counts.notifications} unread` : 'Notifications'}
      className={cn(
        'hover:bg-foreground/8 relative inline-flex size-11 items-center justify-center rounded-full',
        className,
      )}
    >
      <Bell className="size-6" strokeWidth={2.2} />
      {counts.notifications > 0 ? <Dot count={counts.notifications} /> : null}
    </Link>
  )
}
