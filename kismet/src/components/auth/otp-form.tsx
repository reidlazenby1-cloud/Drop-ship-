'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldError, Input, Label } from '@/components/ui/input'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { preflightOtp } from '@/app/(auth)/actions'
import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

type Intent = 'login' | 'signup'

function otpErrorCopy(message: string, intent: Intent): string {
  const m = message.toLowerCase()
  if (m.includes('signups not allowed') || m.includes('user not found')) {
    return intent === 'login'
      ? `No ${brand.name} account with that email yet. Join instead?`
      : "We can't create an account right now."
  }
  if (m.includes('database error')) return "We can't create an account with this email."
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) {
    return 'Too many attempts. Wait a minute, then request a new code.'
  }
  if (m.includes('invalid') && m.includes('email')) return "That email doesn't look right."
  return 'Could not send your code. Check your connection and try again.'
}

export function OtpForm({ intent, birthdate, next }: { intent: Intent; birthdate?: string; next: string }) {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const pre = await preflightOtp(email)
      if (!pre.ok) {
        setError(pre.message)
        return
      }
      const supabase = getSupabaseBrowser()
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: pre.email,
        options: {
          shouldCreateUser: intent === 'signup',
          data: intent === 'signup' && birthdate ? { birthdate } : undefined,
        },
      })
      if (otpError) {
        setError(otpErrorCopy(otpError.message, intent))
        return
      }
      setEmail(pre.email)
      setStep('code')
      setCode('')
      setCooldown(30)
    } finally {
      setBusy(false)
    }
  }

  async function verify(token: string) {
    setError(null)
    setBusy(true)
    const supabase = getSupabaseBrowser()
    const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    if (verifyError) {
      setBusy(false)
      setCode('')
      setError(
        verifyError.message.toLowerCase().includes('expired')
          ? 'That code expired. Send a new one.'
          : "That code didn't work. Check your email and try again.",
      )
      return
    }
    // The browser client has written the session cookies; the proxy and server components read them.
    // A pending invite (from /i/<code>) is attached to the account by the server; a failure never blocks sign-in.
    await fetch('/i/claim', { method: 'POST' }).catch(() => undefined)
    router.replace(next)
    router.refresh()
  }

  if (step === 'code') {
    return (
      <div className="flex flex-col gap-5">
        <div className="bg-muted flex items-start gap-3 rounded-2xl p-4">
          <Mail className="text-link mt-0.5 size-5 shrink-0" />
          <p className="text-sm">
            We sent a 6-digit code to <span className="font-bold">{email}</span>. It expires in 15 minutes.
          </p>
        </div>
        <CodeInput
          value={code}
          disabled={busy}
          onChange={(v) => {
            setCode(v)
            if (v.length === 6) void verify(v)
          }}
        />
        <FieldError>{error}</FieldError>
        <Button size="lg" className="w-full" loading={busy} disabled={code.length !== 6} onClick={() => verify(code)}>
          {intent === 'signup' ? 'Verify and start' : 'Sign in'}
        </Button>
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 font-semibold"
            onClick={() => {
              setStep('email')
              setError(null)
            }}
          >
            <ArrowLeft className="size-4" /> Different email
          </button>
          <button
            type="button"
            disabled={cooldown > 0 || busy}
            className="text-link disabled:text-muted-foreground font-semibold"
            onClick={() => sendCode()}
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={sendCode} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(error) || undefined}
        />
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!email}>
        Email me a code
      </Button>
      <p className="text-muted-foreground text-center text-xs">
        No passwords. We email you a one-time code every time.
      </p>
    </form>
  )
}

function CodeInput({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    inputRef.current?.focus()
  }, [])
  return (
    <div className="relative">
      <input
        ref={inputRef}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="6-digit code"
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
      />
      <div className="grid grid-cols-6 gap-2" aria-hidden>
        {Array.from({ length: 6 }).map((_, i) => {
          const char = value[i]
          const active = i === value.length && !disabled
          return (
            <div
              key={i}
              className={cn(
                'bg-card font-display flex aspect-[4/5] items-center justify-center rounded-2xl border-2 text-4xl font-semibold tabular-nums transition-colors',
                char ? 'border-foreground/40' : 'border-input',
                active && 'border-ring shadow-[0_0_0_4px_rgb(225_29_82/0.18)]',
              )}
            >
              {char ?? ''}
            </div>
          )
        })}
      </div>
    </div>
  )
}
