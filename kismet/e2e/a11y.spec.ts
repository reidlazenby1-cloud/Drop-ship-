import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Cookie, type Page } from '@playwright/test'
import type { AxeResults, Result } from 'axe-core'
import { admin, createMember, demoIds } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

/**
 * Accessibility audit: axe-core (WCAG 2.2 A and AA plus axe's best practices) on every primary screen, in
 * both themes. Serious and critical violations fail the run; anything milder is attached to the report so
 * it stays visible without blocking a release.
 */
const THEMES = ['dark', 'light'] as const
type Theme = (typeof THEMES)[number]

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
const BLOCKING = new Set(['serious', 'critical'])

type Screen = {
  name: string
  path: (ids: Fixture) => string
  /** Signed-in screens need a member; public ones are audited signed out. */
  auth: boolean
  /** Audit only this part of the page (for anchors like /#pricing). */
  scope?: string
}

type Fixture = { matchId: string }

const SCREENS: Screen[] = [
  { name: 'landing', path: () => '/', auth: false },
  { name: 'pricing', path: () => '/#pricing', auth: false, scope: '#pricing' },
  { name: 'login', path: () => '/login', auth: false },
  { name: 'discover', path: () => '/discover', auth: true },
  { name: 'today', path: () => '/today', auth: true },
  { name: 'likes', path: () => '/likes', auth: true },
  { name: 'matches', path: () => '/matches', auth: true },
  { name: 'chat', path: ({ matchId }) => `/matches/${matchId}`, auth: true },
  { name: 'profile', path: () => '/profile', auth: true },
  { name: 'settings', path: () => '/settings', auth: true },
  { name: 'premium', path: () => '/premium', auth: true },
]

let cookies: Cookie[] = []
let fixture: Fixture = { matchId: '' }

test.beforeAll(async ({ browser, baseURL }) => {
  const email = uniqueEmail('a11y')
  const me = await createMember({ email, name: 'Ari', gender: 'woman', showMe: ['man'] })
  const other = await createMember({ email: uniqueEmail('a11yb'), name: 'Jonah', gender: 'man', showMe: ['woman'] })
  const [lo, hi] = me < other ? [me, other] : [other, me]
  const { data: match, error } = await admin.from('matches').insert({ user_a: lo, user_b: hi }).select('id').single()
  if (error) throw error
  await admin.from('messages').insert([
    { match_id: match.id, kind: 'text', sender_id: other, body: 'That taco place on 6th, this Thursday?' },
    { match_id: match.id, kind: 'text', sender_id: me, body: 'Only if we split the elote.' },
  ])
  // A few likes waiting, so the Likes screen shows its real (blurred) state rather than the empty one.
  for (const liker of await demoIds('man', 'woman', 2)) {
    await admin.from('swipes').insert({ swiper_id: liker, target_id: me, action: 'like' })
  }
  fixture = { matchId: match.id }

  const context = await browser.newContext({ baseURL })
  const page = await context.newPage()
  await signInWithEmail(page, email, '/discover')
  cookies = await context.cookies()
  await context.close()
})

async function useTheme(page: Page, theme: Theme) {
  await page.addInitScript((value) => window.localStorage.setItem('theme', value), theme)
}

/** Scrolls the whole page so scroll-triggered reveals have run, then settles back where it started. */
async function revealAll(page: Page) {
  await page.evaluate(async () => {
    const start = window.scrollY
    const step = Math.round(window.innerHeight * 0.8)
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
    window.scrollTo(0, start)
  })
}

/**
 * Waits for entrances to finish so contrast is measured at rest, not halfway through a fade: CSS and view
 * transitions (finite Web Animations) must be done, and spring animations (which write inline styles every
 * frame) must have been quiet for a moment. Ambient loops never settle, so the quiet wait is capped.
 */
async function settle(page: Page) {
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
    undefined,
    { timeout: 10_000 },
  )
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const quietFor = 500
        const done = () => {
          observer.disconnect()
          clearTimeout(cap)
          resolve()
        }
        let timer = setTimeout(done, quietFor)
        const cap = setTimeout(done, 5_000)
        const observer = new MutationObserver(() => {
          clearTimeout(timer)
          timer = setTimeout(done, quietFor)
        })
        observer.observe(document.body, { attributes: true, attributeFilter: ['style'], subtree: true })
      }),
  )
}

function describe(violation: Result) {
  const targets = violation.nodes
    .slice(0, 4)
    .map((n) => `    ${n.target.join(' ')}\n      ${n.failureSummary?.split('\n').slice(1).join(' ').trim()}`)
    .join('\n')
  return `[${violation.impact}] ${violation.id}: ${violation.help} (${violation.nodes.length})\n${targets}`
}

for (const theme of THEMES) {
  for (const screen of SCREENS) {
    test(`${screen.name} has no serious accessibility issues (${theme})`, async ({ page, context }, testInfo) => {
      if (screen.auth) await context.addCookies(cookies)
      await useTheme(page, theme)
      const response = await page.goto(screen.path(fixture))
      expect(response?.status()).toBeLessThan(400)
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
      await expect(page.locator('h1, h2').first()).toBeVisible()
      await revealAll(page)
      if (screen.scope) await page.locator(screen.scope).scrollIntoViewIfNeeded()
      await settle(page)

      let builder = new AxeBuilder({ page }).withTags(TAGS).exclude('nextjs-portal')
      if (screen.scope) builder = builder.include(screen.scope)
      const results: AxeResults = await builder.analyze()

      const blocking = results.violations.filter((v) => BLOCKING.has(v.impact ?? ''))
      const advisory = results.violations.filter((v) => !BLOCKING.has(v.impact ?? ''))
      if (advisory.length) {
        await testInfo.attach('advisory', { body: advisory.map(describe).join('\n\n'), contentType: 'text/plain' })
      }
      expect(blocking.map(describe).join('\n\n'), `${screen.name} (${theme})`).toBe('')
    })
  }
}

/** The first Tab offers a way past the navigation, and taking it lands keyboard focus in the page itself. */
for (const screen of [SCREENS[0]!, SCREENS.find((s) => s.name === 'discover')!]) {
  test(`${screen.name}: keyboard users can skip straight to the content`, async ({ page, context }) => {
    if (screen.auth) await context.addCookies(cookies)
    await page.goto(screen.path(fixture))
    await expect(page.locator('h1, h2').first()).toBeVisible()
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to content' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('main')))).toBe(true)
  })
}

/**
 * With "reduce motion" on, nothing loops forever and nothing slides in. Today's picks normally rise into
 * place on a spring; every frame is sampled to check they jump straight to their place instead (a moving
 * card would pass through positions between its start and its resting place).
 */
test('reduced motion: no looping animations, no moving entrances', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const offsets = new Set<number>()
    Object.assign(window, { __offsets: offsets })
    const started = performance.now()
    const sample = () => {
      for (const li of document.querySelectorAll('main li')) {
        const transform = getComputedStyle(li).transform
        if (transform && transform !== 'none') offsets.add(Math.round(new DOMMatrixReadOnly(transform).m42))
      }
      if (performance.now() - started < 4_000) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })

  // The landing page signed out (members are sent to the app), then the app.
  for (const path of ['/', '/today']) {
    if (path === '/today') await context.addCookies(cookies)
    await page.goto(path)
    await expect(page.locator('h1, h2').first()).toBeVisible()
    await settle(page)
    const looping = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length,
    )
    expect(looping, `${path} loops animations`).toBe(0)
  }

  await expect(page.locator('main li article').first()).toBeVisible()
  const offsets = await page.evaluate(() => [...(window as unknown as { __offsets: Set<number> }).__offsets])
  const inBetween = offsets.filter((y) => y > 1 && y < 23)
  expect(inBetween, `cards moved through ${offsets.join(', ')}px`).toEqual([])
})
