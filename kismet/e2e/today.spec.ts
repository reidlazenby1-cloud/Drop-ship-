import { expect, test } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

test("today's picks: three free picks, locked teasers open the paywall, liking marks the pick", async ({ page }) => {
  const email = uniqueEmail('today')
  const me = await createMember({ email, name: 'Rowan', gender: 'woman', showMe: ['man'] })

  await signInWithEmail(page, email, '/today')
  await expect(page.getByRole('heading', { name: /Today.s Kismet/ })).toBeVisible()
  await expect(page.getByText(/New picks in/)).toBeVisible()

  const likes = page.getByRole('button', { name: 'Like', exact: true })
  await expect(likes).toHaveCount(3)
  await expect(page.getByText(/3 more picks today/)).toBeVisible()

  await page.getByRole('button', { name: 'Unlock picks' }).click()
  await expect(page.getByRole('heading', { name: 'Unlock all of today’s picks' })).toBeVisible()
  await page.getByRole('button', { name: 'Not now' }).click()

  await likes.first().click()
  await expect(page.getByText('Liked', { exact: true }).first()).toBeVisible()
  await expect(likes).toHaveCount(2)

  // Picks are fixed for the day: a reload shows the same three, with the like remembered.
  await page.reload()
  await expect(page.getByText('Liked', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Like', exact: true })).toHaveCount(2)

  const { count } = await admin.from('daily_picks').select('*', { count: 'exact', head: true }).eq('user_id', me)
  // All ten are stored up front, so upgrading later unlocks them without reshuffling the day.
  expect(count).toBe(10)
})
