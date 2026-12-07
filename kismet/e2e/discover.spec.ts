import { expect, test } from '@playwright/test'
import { admin, createMember, demoIds } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

test.describe.configure({ mode: 'serial' })

test('likes page: free members see blurred likes, premium members match instantly', async ({ page }) => {
  const email = uniqueEmail('likes')
  const me = await createMember({ email, name: 'Avery', gender: 'woman', showMe: ['man'] })
  const likers = await demoIds('man', 'woman', 3)
  expect(likers.length).toBeGreaterThan(0)
  for (const liker of likers) {
    await admin
      .from('swipes')
      .insert({ swiper_id: liker, target_id: me, action: 'like', comment: 'Your Sunday sounds perfect' })
  }

  await signInWithEmail(page, email, '/likes')
  await expect(page.getByRole('heading', { name: 'Likes you' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'See who likes you' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Locked like/ }).first()).toBeVisible()

  await admin
    .from('profiles')
    .update({ premium_comp_until: new Date(Date.now() + 86400000).toISOString() })
    .eq('id', me)
  await page.reload()
  await expect(page.getByText('“Your Sunday sounds perfect”').first()).toBeVisible()
  await page.getByText('“Your Sunday sounds perfect”').first().click()
  await page.getByRole('button', { name: 'Like', exact: true }).click()
  await expect(page.getByRole('heading', { name: "It's kismet." })).toBeVisible()
  // First match shows the first-date safety card before chatting.
  await page.getByRole('button', { name: 'Send a message' }).click()
  await expect(page.getByRole('heading', { name: 'Before you meet' })).toBeVisible()
})

test('discover: drag to pass, grid toggle, and the free like cap opens the paywall', async ({ page }) => {
  const email = uniqueEmail('deck')
  await createMember({ email, name: 'Blake', gender: 'man', showMe: ['woman'] })
  await admin.from('app_config').update({ free_daily_likes: 2 }).eq('id', 1)
  try {
    await signInWithEmail(page, email, '/discover')
    const card = page.locator('[data-state="top"]')
    await expect(card).toBeVisible()
    const firstId = await card.getAttribute('data-card-id')

    // Drag left = Pass
    const box = (await card.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    for (let s = 1; s <= 10; s++) await page.mouse.move(box.x + box.width / 2 - s * 32, box.y + box.height / 2)
    await page.mouse.up()
    await expect(page.locator('[data-state="top"]')).not.toHaveAttribute('data-card-id', firstId!)

    // Two likes allowed, the third hits the cap, even when tapped in quick succession.
    await page.getByRole('button', { name: 'Like', exact: true }).click()
    await page.getByRole('button', { name: 'Like', exact: true }).click()
    await page.getByRole('button', { name: 'Like', exact: true }).click()
    await expect(page.getByRole('heading', { name: "You're out of likes for today" })).toBeVisible()
    await page.getByRole('button', { name: 'Not now' }).click()

    await page.getByRole('tab', { name: 'Grid view' }).click()
    await expect(page.getByRole('button', { name: /^Open .+, \d+/ }).first()).toBeVisible()
    await page
      .getByRole('button', { name: /^Open .+, \d+/ })
      .first()
      .click()
    await expect(page.getByRole('dialog')).toBeVisible()
  } finally {
    await admin.from('app_config').update({ free_daily_likes: 25 }).eq('id', 1)
  }
})
