'use client'

import { useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import {
  Check,
  ChevronRight,
  Crown,
  Download,
  FileText,
  Gift,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { brand } from '@/config/brand'
import { REFERRAL_RULES, rewardSummary } from '@/config/referrals'
import { deleteAccountAction } from '@/app/(app)/settings/actions'
import { cn } from '@/lib/utils'
import { promptInstall, useInstallState } from '@/components/pwa/install'
import { IosInstallSheet } from '@/components/pwa/ios-install-sheet'
import { disablePush, usePushState } from '@/lib/client/push'
import { publicEnv } from '@/lib/env'
import type { Entitlements } from '@/lib/types'
import type { Database } from '@/lib/supabase/database.types'

type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

/** Lifecycle switches (lifecycle_preferences). Every one defaults to on. */
export type ReminderPrefs = { likesDigest: boolean; reminders: boolean; picksPush: boolean; winback: boolean }

export function SettingsView(props: {
  userId: string
  email: string | null
  paused: boolean
  emailOnMatch: boolean
  emailOnMessage: boolean
  pushOnMatch: boolean
  pushOnMessage: boolean
  pushOnLike: boolean
  reminders: ReminderPrefs
  unit: 'mi' | 'km'
  premium: boolean
  tier: Entitlements['tier']
  subscription: Entitlements['subscription']
}) {
  const supabase = getSupabaseBrowser()
  const [paused, setPaused] = useState(props.paused)
  const [emailOnMatch, setEmailOnMatch] = useState(props.emailOnMatch)
  const [emailOnMessage, setEmailOnMessage] = useState(props.emailOnMessage)
  const [unit, setUnit] = useState(props.unit)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, startDelete] = useTransition()
  const { theme, setTheme } = useTheme()
  // The theme is only known in the browser; avoid a hydration mismatch on the toggle.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  const update = async (values: ProfileUpdate, revert: () => void) => {
    const { error } = await supabase.from('profiles').update(values).eq('id', props.userId)
    if (error) {
      revert()
      toast.error(friendlyError(error))
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-16 lg:px-8 lg:pt-6">
      <h1 className="font-display text-4xl leading-none font-semibold">Settings</h1>

      <Group title="Membership">
        {props.premium ? (
          <Row
            title={props.tier === 'select' ? brand.selectName : brand.premiumName}
            hint={
              props.subscription?.current_period_end
                ? `${props.subscription.cancel_at_period_end ? 'Ends' : 'Renews'} ${new Date(props.subscription.current_period_end).toLocaleDateString()}`
                : 'Active'
            }
          >
            <form action="/api/stripe/portal" method="post">
              <Button size="sm" variant="outline" type="submit">
                Manage
              </Button>
            </form>
          </Row>
        ) : (
          <Link href="/premium" className="hover:bg-foreground/5 flex items-center justify-between gap-3 px-4 py-4">
            <span className="flex items-center gap-3">
              <Crown className="text-link size-5" />
              <span>
                <span className="block font-bold">Upgrade to {brand.premiumName}</span>
                <span className="text-muted-foreground text-sm">See who likes you, unlimited likes, daily picks</span>
              </span>
            </span>
            <ChevronRight className="text-muted-foreground size-5" />
          </Link>
        )}
        <Link href="/invite" className="hover:bg-foreground/5 flex items-center justify-between gap-3 px-4 py-4">
          <span className="flex items-center gap-3">
            <Gift className="text-link size-5" />
            <span>
              <span className="block font-bold">Invite friends</span>
              <span className="text-muted-foreground block text-sm first-letter:uppercase">
                {rewardSummary(REFERRAL_RULES)} once they’re set up
              </span>
            </span>
          </span>
          <ChevronRight className="text-muted-foreground size-5" />
        </Link>
      </Group>

      <Group title="Discovery">
        <Row title="Pause my profile" hint="Hide from Discover. Matches and chats keep working.">
          <Switch
            checked={paused}
            aria-label="Pause my profile"
            onCheckedChange={async (value) => {
              setPaused(value)
              const { error } = await supabase.rpc('set_paused', { p_paused: value })
              if (error) {
                setPaused(!value)
                toast.error(friendlyError(error))
              } else toast.success(value ? 'Paused. Take all the time you need.' : "You're back. Welcome!")
            }}
          />
        </Row>
        <Row title="Distance units">
          <div className="bg-muted flex rounded-full p-1">
            {(['mi', 'km'] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                onClick={() => {
                  const previous = unit
                  setUnit(u)
                  void update({ distance_unit: u }, () => setUnit(previous))
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-sm font-bold transition',
                  unit === u ? 'bg-background shadow-sm' : 'text-muted-foreground',
                )}
              >
                {u}
              </button>
            ))}
          </div>
        </Row>
      </Group>

      {publicEnv.vapidPublicKey ? (
        <PushGroup
          initial={{ match: props.pushOnMatch, message: props.pushOnMessage, like: props.pushOnLike }}
          update={update}
        />
      ) : null}

      <Group title="Email">
        <Row title="New matches" hint="An email when you match and haven't opened the app.">
          <Switch
            checked={emailOnMatch}
            aria-label="Email me about new matches"
            onCheckedChange={(value) => {
              setEmailOnMatch(value)
              void update({ email_on_match: value }, () => setEmailOnMatch(!value))
            }}
          />
        </Row>
        <Row
          title="New messages"
          hint="Only after 10 minutes unread, at most every 6 hours per chat. Never the message text."
        >
          <Switch
            checked={emailOnMessage}
            aria-label="Email me about new messages"
            onCheckedChange={(value) => {
              setEmailOnMessage(value)
              void update({ email_on_message: value }, () => setEmailOnMessage(!value))
            }}
          />
        </Row>
      </Group>

      <RemindersGroup initial={props.reminders} />

      <Group title="Appearance">
        <Row title="Theme">
          <div className="bg-muted flex rounded-full p-1">
            {[
              { value: 'system', icon: Monitor, label: 'System' },
              { value: 'dark', icon: Moon, label: 'Dark' },
              { value: 'light', icon: Sun, label: 'Light' },
            ].map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={hydrated ? theme === value : undefined}
                onClick={() => setTheme(value)}
                className={cn(
                  'rounded-full p-2 transition',
                  hydrated && theme === value ? 'bg-background shadow-sm' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </Row>
      </Group>

      <Group title="App">
        <InstallRow />
      </Group>

      <Group title="Safety & privacy">
        <LinkRow href="/settings/safety" icon={ShieldCheck} title="Your account standing" />
        <LinkRow href="/safety" icon={ShieldCheck} title="Safety center" />
        <LinkRow href="/guidelines" icon={FileText} title="Community Guidelines" />
        <LinkRow href="/privacy" icon={FileText} title="Privacy Policy" />
        <LinkRow href="/terms" icon={FileText} title="Terms of Service" />
        <a
          href="/api/account/export"
          className="hover:bg-foreground/5 flex items-center justify-between gap-3 px-4 py-4"
        >
          <span className="flex items-center gap-3 font-semibold">
            <Download className="text-muted-foreground size-5" /> Download my data
          </span>
          <ChevronRight className="text-muted-foreground size-5" />
        </a>
      </Group>

      <Group title="Account">
        <Row title="Signed in as" hint={props.email ?? 'Google account'}>
          <form
            action="/auth/signout"
            method="post"
            onSubmit={(event) => {
              // Stop pushes to this device for this account before the session ends.
              event.preventDefault()
              const form = event.currentTarget
              void disablePush({ keepBrowserSubscription: true })
                .catch(() => undefined)
                .finally(() => form.submit())
            }}
          >
            <Button size="sm" variant="outline" type="submit">
              <LogOut /> Sign out
            </Button>
          </form>
        </Row>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="text-destructive hover:bg-destructive/5 flex w-full items-center gap-3 px-4 py-4 text-left font-semibold"
        >
          <Trash2 className="size-5" /> Delete account
        </button>
      </Group>

      <p className="text-muted-foreground mt-8 text-center text-xs">
        Need help?{' '}
        <a className="font-semibold underline" href={`mailto:${brand.supportEmail}`}>
          {brand.supportEmail}
        </a>
      </p>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              This permanently deletes your profile, photos, matches and messages, and cancels {brand.premiumName}. It
              can&apos;t be undone. Want a break instead? Pause your profile.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            aria-label="Type DELETE to confirm"
          />
          {deleteError ? <p className="text-destructive text-sm font-semibold">{deleteError}</p> : null}
          <DialogFooter>
            <Button variant="muted" onClick={() => setDeleteOpen(false)}>
              Keep my account
            </Button>
            <Button
              variant="destructive"
              disabled={confirmText.trim().toUpperCase() !== 'DELETE'}
              loading={deleting}
              onClick={() =>
                startDelete(async () => {
                  const result = await deleteAccountAction(confirmText)
                  if (result?.error) setDeleteError(result.error)
                })
              }
            >
              Delete forever
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PushGroup({
  initial,
  update,
}: {
  initial: { match: boolean; message: boolean; like: boolean }
  update: (values: ProfileUpdate, revert: () => void) => Promise<void>
}) {
  const push = usePushState()
  const [prefs, setPrefs] = useState(initial)
  const [howTo, setHowTo] = useState(false)

  const hint = {
    loading: ' ',
    unsupported: 'This browser can’t show notifications. Try Chrome, Edge, Firefox or Safari.',
    'needs-install': `On iPhone and iPad, add ${brand.name} to your Home Screen first.`,
    blocked: 'Blocked in your browser. Allow notifications for this site in its settings, then come back.',
    off: 'Matches and messages the moment they happen.',
    on: 'On for this device.',
  }[push.state]

  const toggle = (key: keyof typeof prefs, column: keyof ProfileUpdate) => (value: boolean) => {
    setPrefs((p) => ({ ...p, [key]: value }))
    void update({ [column]: value } as ProfileUpdate, () => setPrefs((p) => ({ ...p, [key]: !value })))
  }

  return (
    <Group title="Push notifications">
      <Row title="This device" hint={hint}>
        {push.state === 'on' || push.state === 'off' ? (
          <Switch
            checked={push.state === 'on'}
            disabled={push.busy}
            aria-label="Push notifications on this device"
            onCheckedChange={async (value) => {
              try {
                const next = value ? await push.enable() : await push.disable()
                if (value && next === 'blocked') toast.error('Notifications are blocked in your browser settings.')
              } catch {
                toast.error('Couldn’t change notifications. Try again in a moment.')
              }
            }}
          />
        ) : push.state === 'needs-install' ? (
          <>
            <Button size="sm" onClick={() => setHowTo(true)}>
              How
            </Button>
            <IosInstallSheet open={howTo} onOpenChange={setHowTo} />
          </>
        ) : null}
      </Row>
      {push.state === 'on' ? (
        <>
          <Row title="New matches">
            <Switch
              checked={prefs.match}
              aria-label="Push new matches"
              onCheckedChange={toggle('match', 'push_on_match')}
            />
          </Row>
          <Row title="Messages" hint="Shows who wrote and the first line.">
            <Switch
              checked={prefs.message}
              aria-label="Push new messages"
              onCheckedChange={toggle('message', 'push_on_message')}
            />
          </Row>
          <Row title="Likes and stars" hint="At most one like alert every few hours.">
            <Switch
              checked={prefs.like}
              aria-label="Push likes and stars"
              onCheckedChange={toggle('like', 'push_on_like')}
            />
          </Row>
        </>
      ) : null}
    </Group>
  )
}

const REMINDER_KINDS = {
  likesDigest: 'likes_digest',
  reminders: 'reminders',
  picksPush: 'picks_push',
  winback: 'winback',
} as const satisfies Record<keyof ReminderPrefs, string>

function RemindersGroup({ initial }: { initial: ReminderPrefs }) {
  const [prefs, setPrefs] = useState(initial)

  const toggle = (key: keyof ReminderPrefs) => async (value: boolean) => {
    setPrefs((p) => ({ ...p, [key]: value }))
    const { error } = await getSupabaseBrowser().rpc('set_lifecycle_preference', {
      p_kind: REMINDER_KINDS[key],
      p_enabled: value,
    })
    if (error) {
      setPrefs((p) => ({ ...p, [key]: !value }))
      toast.error(friendlyError(error))
    }
  }

  return (
    <Group title="Reminders" note="Never between 10pm and 8am your time.">
      <Row
        title="Daily likes roundup"
        hint="One evening note when new people like you. By push if it’s on, otherwise email."
      >
        <Switch checked={prefs.likesDigest} aria-label="Daily likes roundup" onCheckedChange={toggle('likesDigest')} />
      </Row>
      <Row title="Your turn" hint="A nudge when a match has waited a day for your reply. Once per conversation.">
        <Switch checked={prefs.reminders} aria-label="Your turn reminders" onCheckedChange={toggle('reminders')} />
      </Row>
      {publicEnv.vapidPublicKey ? (
        <Row title="Today’s picks" hint="A push around 9am when your picks are ready.">
          <Switch checked={prefs.picksPush} aria-label="Today’s picks push" onCheckedChange={toggle('picksPush')} />
        </Row>
      ) : null}
      <Row
        title="Catch-up emails"
        hint="If you’ve been away a few days: who’s new near you and who liked you. Three at most."
      >
        <Switch checked={prefs.winback} aria-label="Catch-up emails" onCheckedChange={toggle('winback')} />
      </Row>
    </Group>
  )
}

function InstallRow() {
  const state = useInstallState()
  const [howTo, setHowTo] = useState(false)
  const hint = {
    installed: `You're using the ${brand.name} app.`,
    available: 'Full screen, one tap from your home screen.',
    ios: 'Add it to your Home Screen in two taps.',
    unsupported: 'Open this page in Chrome, Edge or Safari to install.',
  }[state]
  return (
    <Row title={`Install ${brand.name}`} hint={hint}>
      {state === 'installed' ? (
        <Check aria-label="Installed" className="text-success size-5 shrink-0" />
      ) : state === 'available' ? (
        <Button size="sm" onClick={() => void promptInstall()}>
          Install
        </Button>
      ) : state === 'ios' ? (
        <>
          <Button size="sm" onClick={() => setHowTo(true)}>
            How
          </Button>
          <IosInstallSheet open={howTo} onOpenChange={setHowTo} />
        </>
      ) : null}
    </Row>
  )
}

function Group({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="text-muted-foreground mb-2 px-1 text-xs font-black tracking-widest uppercase">{title}</h2>
      <div className="divide-border border-border bg-card divide-y overflow-hidden rounded-3xl border">{children}</div>
      {note ? <p className="text-muted-foreground mt-2 px-1 text-xs">{note}</p> : null}
    </section>
  )
}

function Row({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-4">
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {hint ? <p className="text-muted-foreground text-sm text-pretty">{hint}</p> : null}
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  )
}

function LinkRow({ href, icon: Icon, title }: { href: string; icon: typeof ShieldCheck; title: string }) {
  return (
    <Link href={href} className="hover:bg-foreground/5 flex items-center justify-between gap-3 px-4 py-4">
      <span className="flex items-center gap-3 font-semibold">
        <Icon className="text-muted-foreground size-5" /> {title}
      </span>
      <ChevronRight className="text-muted-foreground size-5" />
    </Link>
  )
}
