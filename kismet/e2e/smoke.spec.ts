import { expect, test, type Page } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

/** Fails on sideways scrolling: nothing may be wider than the (mobile) viewport. */
async function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

/**
 * The sandbox has a placeholder Stripe key and no route to Stripe, so the paywall logs that it fell back to list
 * prices (the dev server forwards server logs to the browser). That path is expected here and covered by premium.spec.
 */
const EXPECTED = ['[billing] could not load prices', '[billing] could not load packs']

/** Every signed-in screen renders without console errors, hydration mismatches, prerender insights or sideways scroll. */
test('app screens render cleanly', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() !== 'error' || EXPECTED.some((e) => m.text().includes(e))) return
    problems.push(`${page.url()}: ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => problems.push(`${page.url()}: ${e.message}`))

  const email = uniqueEmail('smoke')
  const me = await createMember({ email, name: 'Sky', gender: 'woman', showMe: ['man'] })
  const other = await createMember({ email: uniqueEmail('smokeb'), name: 'Leo', gender: 'man', showMe: ['woman'] })
  const [lo, hi] = me < other ? [me, other] : [other, me]
  const { data: match } = await admin.from('matches').insert({ user_a: lo, user_b: hi }).select('id').single()
  await admin
    .from('messages')
    .insert({ match_id: match!.id, kind: 'text', sender_id: other, body: 'Coffee this week?' })

  await signInWithEmail(page, email, '/discover')
  for (const path of [
    '/discover',
    '/likes',
    '/matches',
    `/matches/${match!.id}`,
    `/u/${other}`,
    '/profile',
    '/profile/edit',
    '/notifications',
    '/settings',
    '/premium',
  ]) {
    await page.goto(path)
    await expect(page.locator('h1, h2').first()).toBeVisible()
    await page.waitForTimeout(600)
    expect(await horizontalOverflow(page), `${path} scrolls sideways`).toBeLessThanOrEqual(0)
  }
  expect(problems).toEqual([])
})

test('public pages render cleanly', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (m) => {
    // The landing page shows live prices, so it hits the same expected billing fallback as the app.
    if (m.type() !== 'error' || EXPECTED.some((e) => m.text().includes(e))) return
    problems.push(`${page.url()}: ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => problems.push(`${page.url()}: ${e.message}`))
  for (const path of ['/', '/safety', '/guidelines', '/terms', '/privacy', '/login', '/signup', '/age-restricted']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
    await expect(page.locator('h1').first()).toBeVisible()
    expect(await horizontalOverflow(page), `${path} scrolls sideways`).toBeLessThanOrEqual(0)
  }
  expect(problems).toEqual([])
})

/** The phone menu loads its sheet on first use; it must still open, close and navigate like before. */
test('site menu on phones opens, closes and navigates', async ({ page }) => {
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu' })
  // While the sheet is open the page behind it is hidden from assistive tech, so check the state directly.
  const menuButton = page.locator('header button[aria-label="Menu"]')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  const sheet = page.getByRole('dialog', { name: 'Menu' })
  await expect(sheet.getByRole('navigation', { name: 'Site menu' })).toBeVisible()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeFocused()

  await menu.click()
  await sheet.getByRole('link', { name: 'Pricing' }).click()
  await expect(sheet).toBeHidden()
  await expect(page).toHaveURL(/#pricing$/)
  await expect(page.locator('#pricing')).toBeInViewport()
})

/** Uptime monitors and deploy checks rely on this: answered live from the database, never cached. */
test('health check answers live from the database', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toContain('no-store')
  expect(await response.json()).toMatchObject({ status: 'ok', database: 'ok' })
  expect((await request.head('/api/health')).status()).toBe(200)
})
