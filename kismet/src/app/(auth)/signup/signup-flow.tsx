'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/input'
import { DobInput } from '@/components/auth/dob-input'
import { GoogleButton } from '@/components/auth/google-button'
import { OtpForm } from '@/components/auth/otp-form'
import { OrDivider } from '@/components/auth/auth-shell'
import { confirmAge } from '@/app/(auth)/actions'
import { parseDob, type DobParts } from '@/lib/dates'
import { publicEnv } from '@/lib/env'
import { brand } from '@/config/brand'

export function SignupFlow() {
  const router = useRouter()
  const [dob, setDob] = useState<DobParts>({ month: '', day: '', year: '' })
  const [confirmedDob, setConfirmedDob] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submitDob = (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = parseDob(dob)
    if ('error' in parsed) {
      setError(parsed.error)
      return
    }
    setError(null)
    startTransition(async () => {
      const result = await confirmAge(dob)
      if (result.status === 'underage') {
        router.replace('/age-restricted')
        return
      }
      if (result.status === 'error') {
        setError(result.message)
        return
      }
      setConfirmedDob(parsed.iso)
    })
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {confirmedDob ? (
        <motion.div
          key="method"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        >
          {publicEnv.googleSignIn ? (
            <>
              <GoogleButton next="/onboarding" label="Sign up with Google" />
              <OrDivider />
            </>
          ) : null}
          <OtpForm intent="signup" birthdate={confirmedDob} next="/onboarding" />
          <p className="text-muted-foreground mt-6 text-center text-xs leading-relaxed">
            By joining you agree to our{' '}
            <Link href="/terms" className="underline">
              Terms
            </Link>
            ,{' '}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/guidelines" className="underline">
              Community Guidelines
            </Link>
            .
          </p>
        </motion.div>
      ) : (
        <motion.form
          key="dob"
          onSubmit={submitDob}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className="flex flex-col gap-5"
        >
          <div>
            <p className="text-lg font-bold">First, your birthday.</p>
            <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
              <Lock className="size-3.5" /> {brand.name} is 18+. Others see your age, never your birthday.
            </p>
          </div>
          <DobInput value={dob} onChange={setDob} invalid={Boolean(error)} autoFocus />
          <FieldError>{error}</FieldError>
          <Button type="submit" size="lg" className="w-full" loading={pending}>
            Continue
          </Button>
          <p className="text-muted-foreground text-center text-sm">
            Already have an account?{' '}
            <Link href="/login" className="text-link font-bold hover:underline">
              Sign in
            </Link>
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  )
}
