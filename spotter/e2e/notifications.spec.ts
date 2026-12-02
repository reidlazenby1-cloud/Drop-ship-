import { expect, test } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

test('notification center, pause and email preferences', async ({ page }) => {
  const email = uniqueEmail('notif')
  const me = await createMember({ email, name: 'Harper', gender: 'woman', showMe: ['man'] })
  const other = await createMember({ email: uniqueEmail('notifb'), name: 'Theo', gender: 'man', showMe: ['woman'] })
  const [lo, hi] = me < other ? [me, other] : [other, me]
  const { data: match } = await admin.from('matches').insert({ user_a: lo, user_b: hi }).select('id').single()
  await admin.from('notifications').insert({ user_id: me, type: 'match', actor_id: other, match_id: match!.id })

  await signInWithEmail(page, email, '/notifications')
  await expect(page.getByText('You and Theo are a superset.')).toBeVisible()
  await page.getByText('You and Theo are a superset.').click()
  await expect(page).toHaveURL(new RegExp(`/matches/${match!.id}`))

  await page.goto('/settings')
  await page.getByRole('switch', { name: 'Pause my profile' }).click()
  await expect(page.getByText('Paused. Take your rest day.')).toBeVisible()
  await page.getByRole('switch', { name: 'Email me about new messages' }).click()
  await expect
    .poll(async () => (await admin.from('profiles').select('status, email_on_message').eq('id', me).single()).data)
    .toEqual({
      status: 'paused',
      email_on_message: false,
    })
  await page.goto('/discover')
  await expect(page.getByText('Your profile is paused.', { exact: false }).first()).toBeVisible()
})
