import { expect, test } from '@playwright/test'
import path from 'node:path'
import { signUpWithEmail, uniqueEmail } from './helpers'

const fixture = (name: string) => path.join(__dirname, 'fixtures', name)

test('under-18 birthday is stopped at the door', async ({ page }) => {
  await page.goto('/signup')
  const year = String(new Date().getFullYear() - 16)
  await page.getByPlaceholder('MM').fill('01')
  await page.getByPlaceholder('DD').fill('15')
  await page.getByPlaceholder('YYYY').fill(year)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/age-restricted/)
  await expect(page.getByRole('heading', { name: '18+ only.' })).toBeVisible()
  // The block sticks: going back to signup bounces again.
  await page.goto('/signup')
  await expect(page).toHaveURL(/age-restricted/)
})

test('email signup through full onboarding', async ({ page }) => {
  const email = uniqueEmail('onboard')
  await signUpWithEmail(page, email)

  // 1. Basics (birthday is locked from signup)
  await expect(page.getByRole('heading', { name: "Who's lifting?" })).toBeVisible()
  await expect(page.getByText('Locked in.')).toBeVisible()
  await page.getByLabel('First name').fill('Jordan')
  await page.getByRole('button', { name: 'Continue' }).click()

  // 2. Identity
  await expect(page.getByRole('heading', { name: 'You + who you want' })).toBeVisible()
  await page.getByRole('button', { name: 'Woman', exact: true }).click()
  await page.getByRole('button', { name: 'Men', exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 3. Location
  await expect(page.getByRole('heading', { name: 'Where do you train?' })).toBeVisible()
  await page.getByLabel('Search your city').fill('Austin')
  await page
    .getByRole('option', { name: /Austin, TX/ })
    .first()
    .click()
  await expect(page.getByText('Your city', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 4. Photos: upload three, each through the cropper
  await expect(page.getByRole('heading', { name: 'Show up' })).toBeVisible()
  for (const name of ['photo1.jpg', 'photo2.jpg', 'photo3.jpg']) {
    const chooser = page.waitForEvent('filechooser')
    await page
      .getByRole('button', { name: /Required|Add/ })
      .first()
      .click()
    await (await chooser).setFiles(fixture(name))
    await page.getByRole('button', { name: 'Use photo' }).click()
    await expect(page.getByText('Uploading…')).toHaveCount(0, { timeout: 30_000 })
  }
  await expect(page.getByAltText(/Your photo/)).toHaveCount(3)
  await page.getByRole('button', { name: 'Continue' }).click()

  // 5. Prompts
  await expect(page.getByRole('heading', { name: 'Talk your talk' })).toBeVisible()
  const answers = [
    'Till I Collapse, every heavy single',
    'Sauna, long walk, unreasonable brunch',
    'You re-rack your plates',
  ]
  const promptNames = ['My walkout song', 'My rest day looks like', 'Gym green flag']
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Pick a prompt' }).first().click()
    await page.getByRole('button', { name: promptNames[i], exact: true }).click()
    await page.getByLabel(promptNames[i]!).fill(answers[i]!)
  }
  await page.getByRole('button', { name: 'Continue' }).click()

  // 6. Interests
  await expect(page.getByRole('heading', { name: 'Beyond the barbell' })).toBeVisible()
  for (const label of ['Coffee', 'Dogs', 'Hiking', 'Tacos']) {
    await page
      .getByRole('button', { name: new RegExp(label) })
      .first()
      .click()
  }
  await page.getByLabel('Job').fill('Physical therapist')
  await page.getByRole('button', { name: 'Continue' }).click()

  // 7. Split Sync
  await expect(page.getByRole('heading', { name: 'Split Sync' })).toBeVisible()
  await page.getByRole('button', { name: 'PPL ×2' }).click()
  await page.getByRole('button', { name: /Before sunrise/ }).click()
  await page.getByRole('button', { name: /Powerlifting/ }).click()
  await page.getByRole('button', { name: /Consistent/ }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 8. Pledge
  await expect(page.getByRole('heading', { name: 'The Spotter pledge' })).toBeVisible()
  await page.getByRole('button', { name: "I'm in. Let's lift." }).click()
  await expect(page).toHaveURL(/\/discover/)
})
