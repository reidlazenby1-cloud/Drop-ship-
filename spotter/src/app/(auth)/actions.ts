'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { getClientIp, hashForBucket } from '@/lib/auth/request'
import { parseDob } from '@/lib/dates'
import { isProduction } from '@/lib/env'

const AGE_BLOCK_COOKIE = 'sp_age_block'
const DOB_COOKIE = 'sp_dob'

export type AgeResult = { status: 'ok' } | { status: 'underage' } | { status: 'error'; message: string }

/** Step one of signup: the 18+ gate. The database enforces it again when the account is created. */
export async function confirmAge(input: { month: string; day: string; year: string }): Promise<AgeResult> {
  const parsed = parseDob(input)
  if ('error' in parsed) return { status: 'error', message: parsed.error }
  const store = await cookies()
  if (parsed.age < 18) {
    store.set(AGE_BLOCK_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: 60 * 60 * 24,
      path: '/',
    })
    store.delete(DOB_COOKIE)
    return { status: 'underage' }
  }
  store.set(DOB_COOKIE, parsed.iso, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 60 * 60,
    path: '/',
  })
  return { status: 'ok' }
}

const emailSchema = z.string().trim().toLowerCase().email().max(254)

// Campus and carrier networks put many people behind one IP, so the per-IP cap is generous.
const OTP_PER_IP_PER_HOUR = Number(process.env.OTP_RATE_LIMIT_PER_IP ?? 60)
const OTP_PER_EMAIL_PER_HOUR = Number(process.env.OTP_RATE_LIMIT_PER_EMAIL ?? 6)

/**
 * Rate limits code requests per IP and per email before the browser asks Supabase for a code.
 * Supabase Auth applies its own per-IP limits on top of this.
 */
export async function preflightOtp(
  rawEmail: string,
): Promise<{ ok: true; email: string } | { ok: false; message: string }> {
  const parsed = emailSchema.safeParse(rawEmail)
  if (!parsed.success) return { ok: false, message: "That email doesn't look right." }
  const email = parsed.data
  try {
    const admin = createAdminClient()
    const ip = await getClientIp()
    const [byIp, byEmail] = await Promise.all([
      admin.rpc('rate_limit_hit', {
        p_bucket: `otp:ip:${hashForBucket(ip)}`,
        p_max: OTP_PER_IP_PER_HOUR,
        p_window_seconds: 3600,
      }),
      admin.rpc('rate_limit_hit', {
        p_bucket: `otp:email:${hashForBucket(email)}`,
        p_max: OTP_PER_EMAIL_PER_HOUR,
        p_window_seconds: 3600,
      }),
    ])
    if (byIp.data === false || byEmail.data === false) {
      return { ok: false, message: 'Too many codes requested. Give it an hour, then try again.' }
    }
  } catch (error) {
    // Fail open: the limiter must never lock everyone out if it is misconfigured.
    console.error('[auth] rate limiter unavailable', error)
  }
  return { ok: true, email }
}

export async function getPendingDob(): Promise<string | null> {
  const store = await cookies()
  return store.get(DOB_COOKIE)?.value ?? null
}
