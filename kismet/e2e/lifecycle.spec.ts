import { createHmac } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

/** Same format as src/lib/server/tokens.ts, signed with the APP_SECRET the dev server reads from .env.local. */
function unsubscribeToken(userId: string, kind: string) {
  const payload = `${userId}:${kind}`
  const signature = createHmac('sha256', process.env.APP_SECRET!).update(payload).digest('base64url')
  return Buffer.from(`${payload}:${signature}`).toString('base64url')
}

const prefs = async (id: string) =>
  (
    await admin
      .from('lifecycle_preferences')
      .select('likes_digest, reminders, picks_push, winback_email')
      .eq('user_id', id)
      .maybeSingle()
  ).data

test('reminder switches and their unsubscribe links', async ({ page }) => {
  const email = uniqueEmail('lifecycle')
  const me = await createMember({ email, name: 'Rowan', gender: 'woman', showMe: ['man'] })
  expect(await prefs(me)).toBeNull()

  await signInWithEmail(page, email, '/settings')
  await expect(page.getByText('Never between 10pm and 8am your time.')).toBeVisible()
  const roundup = page.getByRole('switch', { name: 'Daily likes roundup' })
  const turn = page.getByRole('switch', { name: 'Your turn reminders' })
  const catchUp = page.getByRole('switch', { name: 'Catch-up emails' })
  // Everything starts on.
  await expect(roundup).toBeChecked()
  await expect(turn).toBeChecked()
  await expect(catchUp).toBeChecked()

  await roundup.click()
  await expect(roundup).not.toBeChecked()
  await expect
    .poll(() => prefs(me))
    .toEqual({ likes_digest: false, reminders: true, picks_push: true, winback_email: true })

  // The switch survives a reload.
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Daily likes roundup' })).not.toBeChecked()

  // A catch-up email's link turns off only catch-up emails.
  await page.goto(`/api/email/unsubscribe?token=${unsubscribeToken(me, 'winback')}`)
  await expect(page.getByRole('heading', { name: 'Done. Inbox lighter.' })).toBeVisible()
  await expect(page.getByText("You won't get catch-up emails anymore.", { exact: false })).toBeVisible()
  expect(await prefs(me)).toEqual({ likes_digest: false, reminders: true, picks_push: true, winback_email: false })

  await page.goto('/settings')
  await expect(page.getByRole('switch', { name: 'Catch-up emails' })).not.toBeChecked()
  await expect(page.getByRole('switch', { name: 'Your turn reminders' })).toBeChecked()

  // A forged link changes nothing.
  const forged = Buffer.from(`${me}:reminders:not-a-signature`).toString('base64url')
  await page.goto(`/api/email/unsubscribe?token=${forged}`)
  await expect(page.getByRole('heading', { name: 'Link expired' })).toBeVisible()
  expect((await prefs(me))?.reminders).toBe(true)
})
