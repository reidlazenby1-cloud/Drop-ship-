import { expect, type Page } from '@playwright/test'

const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

/** Polls the local Mailpit inbox for the newest Spotter sign-in code sent to `email`. */
export async function readOtp(email: string, since = Date.now() - 60_000): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)
    const json = (await res.json()) as { messages: { Subject: string; Created: string }[] }
    const latest = json.messages
      .filter((m) => new Date(m.Created).getTime() >= since - 5_000)
      .map((m) => m.Subject.match(/(\d{6})/)?.[1])
      .find(Boolean)
    if (latest) return latest
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`No sign-in code arrived for ${email}`)
}

export function uniqueEmail(prefix: string) {
  return `${prefix}+${Date.now()}${Math.floor(Math.random() * 1000)}@e2e.spotter.local`
}

export async function signUpWithEmail(page: Page, email: string, dob = { month: '04', day: '12', year: '1995' }) {
  await page.goto('/signup')
  await page.getByPlaceholder('MM').fill(dob.month)
  await page.getByPlaceholder('DD').fill(dob.day)
  await page.getByPlaceholder('YYYY').fill(dob.year)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Email').fill(email)
  const since = Date.now()
  await page.getByRole('button', { name: 'Email me a code' }).click()
  const code = await readOtp(email, since)
  await page.getByLabel('6-digit code').fill(code)
  await expect(page).toHaveURL(/\/onboarding/)
}

export async function signInWithEmail(page: Page, email: string, next = '/discover') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`)
  await page.getByLabel('Email').fill(email)
  const since = Date.now()
  await page.getByRole('button', { name: 'Email me a code' }).click()
  const code = await readOtp(email, since)
  await page.getByLabel('6-digit code').fill(code)
  await page.waitForURL((url) => url.pathname.startsWith(next.split('?')[0]!))
}
