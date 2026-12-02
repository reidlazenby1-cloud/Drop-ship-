import { expect, test } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

/** Every signed-in screen renders without console errors, hydration mismatches or prerender insights. */
test('app screens render cleanly', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`${page.url()}: ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => problems.push(`${page.url()}: ${e.message}`))

  const email = uniqueEmail('smoke')
  const me = await createMember({ email, name: 'Sky', gender: 'woman', showMe: ['man'] })
  const other = await createMember({ email: uniqueEmail('smokeb'), name: 'Leo', gender: 'man', showMe: ['woman'] })
  const [lo, hi] = me < other ? [me, other] : [other, me]
  const { data: match } = await admin.from('matches').insert({ user_a: lo, user_b: hi }).select('id').single()
  await admin.from('messages').insert({ match_id: match!.id, kind: 'text', sender_id: other, body: 'Leg day?' })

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
  ]) {
    await page.goto(path)
    await expect(page.locator('h1, h2').first()).toBeVisible()
    await page.waitForTimeout(600)
  }
  expect(problems).toEqual([])
})

test('public pages render cleanly', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`${page.url()}: ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => problems.push(`${page.url()}: ${e.message}`))
  for (const path of ['/', '/safety', '/guidelines', '/terms', '/privacy', '/login', '/signup', '/age-restricted']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
    await expect(page.locator('h1').first()).toBeVisible()
  }
  expect(problems).toEqual([])
})
