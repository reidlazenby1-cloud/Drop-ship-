import { expect, test, type Page } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

const SHOTS = process.env.E2E_SCREENSHOTS_DIR

async function shot(page: Page, name: string) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })
}

/** Two matched members; `messages` are inserted as-is (the database scanner tags them). */
async function matchedPair(messages: { from: 'a' | 'b'; body: string }[]) {
  const emailA = uniqueEmail('safea')
  const emailB = uniqueEmail('safeb')
  const a = await createMember({ email: emailA, name: 'Maya', gender: 'woman', showMe: ['man'] })
  const b = await createMember({ email: emailB, name: 'Theo', gender: 'man', showMe: ['woman'] })
  const [lo, hi] = a < b ? [a, b] : [b, a]
  const { data: match, error } = await admin.from('matches').insert({ user_a: lo, user_b: hi }).select('id').single()
  if (error) throw error
  const start = Date.now() - messages.length * 60_000
  for (const [i, m] of messages.entries()) {
    const { error: msgError } = await admin.from('messages').insert({
      match_id: match.id,
      sender_id: m.from === 'a' ? a : b,
      kind: 'text',
      body: m.body,
      created_at: new Date(start + i * 60_000).toISOString(),
    })
    if (msgError) throw msgError
  }
  return { a, b, emailA, emailB, matchId: match.id }
}

test('flagged messages carry a calm note, a report shortcut, and the sender gets "Are you sure?"', async ({ page }) => {
  const { emailA, matchId } = await matchedPair([
    { from: 'a', body: 'Hey Theo! How was your week?' },
    { from: 'b', body: 'Good! Text me on WhatsApp instead, I’m rarely on here' },
    { from: 'b', body: 'Also tacos on Friday?' },
  ])
  const { data: flagged } = await admin.from('messages').select('body, risk_flags').eq('match_id', matchId)
  expect(flagged?.find((m) => m.body?.includes('WhatsApp'))?.risk_flags).toEqual(['off_platform'])
  expect(flagged?.find((m) => m.body?.includes('tacos'))?.risk_flags).toEqual([])

  await signInWithEmail(page, emailA, `/matches/${matchId}`)
  const note = page.getByTestId('risk-note')
  await expect(note).toHaveCount(1)
  await expect(note).toContainText('Be careful')
  await expect(note).toContainText('Wants to move off')
  await expect(note.getByRole('link', { name: 'Safety tips' })).toHaveAttribute('href', '/safety#online')
  await shot(page, 'chat-risk-note')

  // "Does this bother you?" opens the report flow for that message.
  await note.getByRole('button', { name: 'Does this bother you?' }).click()
  await expect(page.getByRole('dialog', { name: 'Report Theo' })).toBeVisible()
  await shot(page, 'chat-report-from-note')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // "Are you sure?": one tap to reconsider, nothing is sent.
  const composer = page.getByLabel('Message')
  await composer.fill('you are such an idiot')
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  const prompt = page.getByTestId('are-you-sure')
  await expect(prompt).toContainText('Are you sure?')
  await shot(page, 'chat-are-you-sure')
  await prompt.getByRole('button', { name: 'Edit message' }).click()
  await expect(prompt).toHaveCount(0)
  await expect(composer).toHaveValue('you are such an idiot')
  await expect(composer).toBeFocused()
  const { count } = await admin
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('match_id', matchId)
    .eq('body', 'you are such an idiot')
  expect(count).toBe(0)

  // A kinder message goes straight through.
  await composer.fill('Tacos Friday sounds great, but let’s keep chatting here for now')
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.getByText('let’s keep chatting here for now')).toBeVisible()
  await expect(prompt).toHaveCount(0)
})

test('Share My Date: a private, expiring link a friend can open without an account', async ({ page, browser }) => {
  const { emailA, matchId } = await matchedPair([
    { from: 'a', body: 'Hey Theo! How was your week?' },
    { from: 'b', body: 'Great, want to grab a drink Saturday?' },
  ])
  await signInWithEmail(page, emailA, `/matches/${matchId}`)

  await page.getByRole('button', { name: 'Conversation options' }).click()
  await page.getByRole('menuitem', { name: 'Share my date' }).click()
  const dialog = page.getByRole('dialog', { name: 'Share my date' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Where').fill('Bar Agricole, 355 11th St')
  await dialog.getByLabel('Notes (optional)').fill('Taking a cab home. I’ll text you by 11.')
  await shot(page, 'share-form')
  await dialog.getByRole('button', { name: 'Create link' }).click()
  const linkInput = dialog.getByTestId('share-link')
  await expect(linkInput).toHaveValue(/\/s\/[A-Za-z0-9_-]{43}$/)
  await shot(page, 'share-created')
  const url = await linkInput.inputValue()
  await expect(dialog.getByText('Live links')).toBeVisible()

  // The friend: no account, no cookies.
  const friend = await browser.newContext()
  const friendPage = await friend.newPage()
  await friendPage.goto(new URL(url).pathname)
  await expect(friendPage.getByRole('heading', { name: 'Maya is meeting Theo' })).toBeVisible()
  await expect(friendPage.getByText('Bar Agricole, 355 11th St')).toBeVisible()
  await expect(friendPage.getByText('Taking a cab home. I’ll text you by 11.')).toBeVisible()
  await expect(friendPage.getByRole('img', { name: 'Theo’s first profile photo' })).toBeVisible()
  await expect(friendPage.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(friendPage.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer')
  await shot(friendPage, 'share-friend-view')

  // Turning the link off works immediately.
  await dialog.getByRole('button', { name: /Turn off the link/ }).click()
  await expect(page.getByText('Link turned off')).toBeVisible()
  await friendPage.reload()
  await expect(friendPage.getByRole('heading', { name: 'This plan isn’t shared anymore' })).toBeVisible()

  // Made-up links show nothing.
  await friendPage.goto('/s/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
  await expect(friendPage.getByRole('heading', { name: 'This link doesn’t work' })).toBeVisible()
  await friend.close()
})
