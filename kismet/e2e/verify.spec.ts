import { expect, test } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

// Chromium's fake camera stands in for the front camera.
test.use({
  permissions: ['camera'],
  launchOptions: {
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    ...(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {}),
  },
})

test('verification: pose selfie on camera, moderator approves, badge appears', async ({ page, browser, baseURL }) => {
  const name = `Quinn ${Array.from({ length: 5 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')}`
  const email = uniqueEmail('verify')
  const me = await createMember({ email, name, gender: 'woman', showMe: ['man'] })

  await signInWithEmail(page, email, '/profile')
  await page.getByRole('link', { name: /Get verified/ }).click()
  await expect(page.getByRole('heading', { name: /Show them it.s really you/ })).toBeVisible()
  await page.getByRole('button', { name: 'Start verification' }).click()

  await expect(page.getByRole('heading', { name: 'Copy this pose' })).toBeVisible()
  await page.getByRole('button', { name: 'Take selfie' }).click()
  await expect(page.getByRole('heading', { name: 'Looking good?' })).toBeVisible()
  await page.getByRole('button', { name: 'Send for review' }).click()
  await expect(page.getByRole('heading', { name: /checking it/ })).toBeVisible()

  const { data: pending } = await admin.from('verifications').select('status, selfie_path').eq('user_id', me).single()
  expect(pending?.status).toBe('pending')
  const folder = await admin.storage.from('verification').list(me)
  expect(folder.data?.length).toBe(1)

  // A moderator compares and approves.
  const modEmail = uniqueEmail('verifymod')
  const mod = await createMember({ email: modEmail, name: 'Morgan', gender: 'man', showMe: ['woman'] })
  await admin.from('profiles').update({ role: 'admin' }).eq('id', mod)
  // The moderator works on a desktop browser, against the same server as the rest of the suite.
  const modContext = await browser.newContext({
    baseURL,
    viewport: { width: 1280, height: 900 },
  })
  const modPage = await modContext.newPage()
  await signInWithEmail(modPage, modEmail, '/admin/verifications')
  const row = modPage.getByRole('listitem').filter({ hasText: name })
  await expect(row.getByRole('img', { name: new RegExp(`Verification selfie from ${name}`) })).toBeVisible()
  await row.getByRole('button', { name: 'Approve verification' }).click()
  await expect(row).toHaveCount(0)
  await modContext.close()

  // The selfie is gone; only the decision is kept.
  const after = await admin.storage.from('verification').list(me)
  expect(after.data?.length ?? 0).toBe(0)

  await page.goto('/verify')
  await expect(page.getByRole('heading', { name: /You.re verified/ })).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByRole('img', { name: 'Photo verified' }).first()).toBeVisible()
})
