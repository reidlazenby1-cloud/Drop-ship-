import { Car, MapPinned, MessageSquareWarning, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

const TIPS = [
  {
    icon: MapPinned,
    title: 'Meet in public',
    body: 'A busy café, a bar with a crowd, a popular park. Not their place, not yours.',
  },
  { icon: Users, title: 'Tell a friend', body: "Share who you're meeting, where, and when you'll check in." },
  { icon: Car, title: 'Own your ride', body: 'Get yourself there and home. Leave whenever you want.' },
  {
    icon: MessageSquareWarning,
    title: 'Trust your gut',
    body: 'Pressure, inconsistencies or money asks are red flags. Report and block.',
  },
]

export function FirstDateSafetyTips({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'default' }) {
  return (
    <ul className={cn('grid gap-3', className)}>
      {TIPS.map(({ icon: Icon, title, body }) => (
        <li key={title} className={cn('flex gap-3 rounded-2xl p-3', tone === 'dark' ? 'bg-white/8' : 'bg-muted')}>
          <Icon className={cn('mt-0.5 size-5 shrink-0', tone === 'dark' ? 'text-brand-400' : 'text-link')} />
          <div>
            <p className="font-bold">{title}</p>
            <p className={cn('text-sm', tone === 'dark' ? 'text-ink-300' : 'text-muted-foreground')}>{body}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
