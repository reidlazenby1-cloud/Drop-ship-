import { expect, test, type Locator, type Page } from '@playwright/test'
import path from 'node:path'
import { signUpWithEmail, uniqueEmail } from './helpers'
import { admin, createMember } from './admin'

const fixture = (name: string) => path.join(__dirname, 'fixtures', name)

const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name })
const next = (page: Page) => page.locator('footer').getByRole('button')
// The choice cards are native radios and checkboxes, visually hidden inside their labels: click through the label.
const choose = (option: Locator) => option.check({ force: true })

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

test('signup through every chapter, resuming after a refresh and in a new tab, then the reveal', async ({
  page,
  context,
}) => {
  test.setTimeout(240_000)
  // Someone compatible nearby, so the reveal has at least one real pick to show.
  await createMember({ email: uniqueEmail('onb-match'), name: 'Theo', gender: 'man', showMe: ['woman'] })

  const email = uniqueEmail('onboard')
  await signUpWithEmail(page, email)

  // Chapter 1: You
  await expect(heading(page, "Let's start with you")).toBeVisible()
  await expect(page.getByText('Chapter 1 of 5')).toBeVisible()
  await expect(page.getByText('Locked in.')).toBeVisible()
  await page.getByLabel('First name').fill('Jordan')
  await next(page).click()

  await expect(heading(page, "You, and who you're into")).toBeVisible()
  await expect(page).toHaveURL(/step=identity/)
  await expect(next(page)).toBeDisabled()
  await choose(page.getByRole('radio', { name: 'Woman', exact: true }))
  await choose(page.getByRole('checkbox', { name: 'Men', exact: true }))
  await next(page).click()

  await expect(heading(page, 'Where are you?')).toBeVisible()
  await page.getByLabel('Search your city').fill('Austin')
  await page
    .getByRole('option', { name: /Austin, TX/ })
    .first()
    .click()
  await expect(page.getByText('Your city', { exact: true })).toBeVisible()
  await next(page).click()

  await expect(heading(page, 'A few basics')).toBeVisible()
  await expect(next(page)).toHaveText('Skip for now')
  await page.getByLabel('Job').fill('Physical therapist')
  await expect(next(page)).toHaveText('Continue')
  await next(page).click()

  // Chapter 2: Your intentions, with the Same Page feedback
  await expect(heading(page, 'What are you looking for?')).toBeVisible()
  await expect(page.getByText('Chapter 2 of 5')).toBeVisible()
  await expect(page.getByText('How this sharpens your matches')).toBeVisible()
  await expect(page.getByRole('meter', { name: 'Match signal' })).toHaveAttribute('aria-valuenow', '0')
  await expect(next(page)).toBeDisabled()
  await choose(page.getByRole('radio', { name: /A long-term partner/ }))
  await expect(page.getByRole('meter', { name: 'Match signal' })).toHaveAttribute('aria-valuenow', '40')
  await next(page).click()

  await expect(heading(page, 'Kids, someday?')).toBeVisible()
  await choose(page.getByRole('radio', { name: 'Want kids', exact: true }))
  // Back and forward keep the answers.
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(heading(page, 'What are you looking for?')).toBeVisible()
  await expect(page.getByRole('radio', { name: /A long-term partner/ })).toBeChecked()
  await page.goForward()
  await expect(heading(page, 'Kids, someday?')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Want kids', exact: true })).toBeChecked()
  await next(page).click()

  // Chapter 3: Your photos, with live coaching
  await expect(heading(page, 'Show your face')).toBeVisible()
  await expect(page.getByText('Start with a clear photo of you')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Photo tips' })).toBeVisible()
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
  await expect(page.getByText('Good start. Add a fourth?')).toBeVisible()
  await next(page).click()

  // Chapter 4: Your prompts, with the coach
  await expect(heading(page, 'Give them an opener')).toBeVisible()
  const prompts = [
    ['My ideal first date', 'Tacos from a truck, then the long way home along the river. You pick dessert?'],
    ['A typical Sunday for me', 'Farmers market at 9, a nap by 2 and chili for the whole street'],
    ['Green flags I look for', 'Kind to waiters, texts back, laughs easily'],
  ] as const
  for (const [prompt] of prompts) {
    await page.getByRole('button', { name: 'Pick a prompt' }).first().click()
    await page.getByRole('button', { name: prompt, exact: true }).click()
  }
  const first = page.getByRole('textbox', { name: prompts[0][0], exact: true })
  await first.fill('Tacos')
  await expect(page.getByTestId('prompt-coach').first()).toContainText('Give them a little more')
  await first.fill('I love to travel and try new things')
  await expect(page.getByTestId('prompt-coach').first()).toContainText('Everyone loves to travel')
  await expect(page.getByTestId('prompt-coach').first()).toContainText('Idea:')
  for (const [prompt, answer] of prompts) {
    await page.getByRole('textbox', { name: prompt, exact: true }).fill(answer)
  }
  await expect(page.getByTestId('prompt-coach').first()).toContainText('Specific and easy to reply to')

  // A refresh lands on the same step with nothing lost, even though Continue was never pressed.
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(heading(page, 'Give them an opener')).toBeVisible()
  for (const [prompt, answer] of prompts) {
    await expect(page.getByRole('textbox', { name: prompt, exact: true })).toHaveValue(answer)
  }

  // So does a brand-new tab (no address-bar step, no tab storage): the server kept the draft.
  const other = await context.newPage()
  await other.goto('/onboarding')
  await expect(heading(other, 'Give them an opener')).toBeVisible()
  await expect(other).toHaveURL(/step=prompts/)
  await expect(other.getByRole('textbox', { name: prompts[1][0], exact: true })).toHaveValue(prompts[1][1])
  await other.close()

  await next(page).click()

  // Chapter 5: the Same Page quiz
  await expect(heading(page, 'Do you drink?')).toBeVisible()
  await expect(page.getByText('Chapter 5 of 5')).toBeVisible()
  await expect(next(page)).toHaveText('Skip for now')
  await choose(page.getByRole('radio', { name: 'Socially', exact: true }))
  await next(page).click()

  await expect(heading(page, 'Do you smoke?')).toBeVisible()
  await choose(page.getByRole('radio', { name: 'Never', exact: true }))
  await next(page).click()

  await expect(heading(page, "What you're into")).toBeVisible()
  for (const label of ['Coffee', 'Dogs', 'Hiking', 'Tacos']) {
    await page
      .getByRole('button', { name: new RegExp(label) })
      .first()
      .click()
  }
  await expect(page.getByRole('meter', { name: 'Match signal' })).toHaveAttribute('aria-valuenow', '100')
  await next(page).click()

  // The pledge, then the reveal
  await expect(heading(page, 'The Kismet pledge')).toBeVisible()
  await next(page).click()

  await expect(page).toHaveURL(/\/onboarding\/welcome/)
  await expect(heading(page, /on the page, Jordan/)).toBeVisible()
  await expect(page.getByRole('heading', { name: /Today.s Kismet/ })).toBeVisible()
  await expect(page.getByRole('img', { name: /% match$/ }).first()).toBeVisible()
  await expect(
    page
      .getByRole('list', { name: /Today.s picks/ })
      .getByRole('article')
      .first(),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  // A soft, skippable look at the memberships
  await expect(heading(page, 'Want more picks like these?')).toBeVisible()
  await expect(page.getByRole('link', { name: 'See Plus plans' })).toHaveAttribute('href', '/premium?tier=plus')
  await expect(page.getByRole('link', { name: 'See Select plans' })).toHaveAttribute('href', '/premium?tier=select')
  await page.getByRole('button', { name: 'Not now' }).click()

  // The verification nudge, then into the app
  await expect(heading(page, 'Get the Verified badge')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Verify now' })).toHaveAttribute('href', '/verify')
  await page.getByRole('link', { name: 'Later, show me my picks' }).click()
  await expect(page).toHaveURL(/\/today/)

  // What the database kept: an active profile with every answer, and the funnel without any draft left over.
  const { data: profile } = await admin
    .from('profiles')
    .select('id, status, job_title, looking_for, kids, drinking, smoking, interests')
    .eq('display_name', 'Jordan')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()
  expect(profile).toMatchObject({
    status: 'active',
    job_title: 'Physical therapist',
    looking_for: 'long_term',
    kids: 'want',
    drinking: 'sometimes',
    smoking: 'never',
  })
  await expect
    .poll(async () => {
      const { data } = await admin
        .from('onboarding_progress')
        .select('step, draft, reached')
        .eq('user_id', profile!.id)
        .single()
      return data
    })
    .toMatchObject({ step: 'done', draft: {} })
  const { data: progress } = await admin
    .from('onboarding_progress')
    .select('reached')
    .eq('user_id', profile!.id)
    .single()
  expect(Object.keys(progress!.reached as Record<string, string>)).toEqual(
    expect.arrayContaining(['basics', 'photos', 'prompts', 'pledge', 'reveal', 'upgrade', 'verify', 'done']),
  )
})
