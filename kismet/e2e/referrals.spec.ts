import { devices, expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { admin, createMember } from './admin'
import { signInWithEmail, signUpWithEmail, uniqueEmail } from './helpers'

/** Fills every onboarding step except the pledge, the way the flow would have saved them. */
async function prepareOnboarding(id: string, name: string) {
  const { error } = await admin
    .from('profiles')
    .update({
      display_name: name,
      gender: 'man',
      show_me: ['woman'],
      city_id: 4671654,
      interests: ['coffee', 'dogs', 'tacos', 'hiking'],
      looking_for: 'long_term',
      kids: 'open',
      drinking: 'sometimes',
      smoking: 'never',
    })
    .eq('id', id)
  if (error) throw error
  await admin.from('profile_prompts').insert([
    { user_id: id, position: 0, prompt_id: 'karaoke_song', answer: 'Anything by ABBA, with feeling' },
    { user_id: id, position: 1, prompt_id: 'typical_sunday', answer: 'Long run, then a longer brunch' },
    { user_id: id, position: 2, prompt_id: 'first_date', answer: 'Tacos and a walk by the river' },
  ])
  for (const fill of ['#e11d52', '#d4a24c', '#7c5cff']) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><rect width="1080" height="1350" fill="${fill}"/></svg>`
    const image = await sharp(Buffer.from(svg)).jpeg().toBuffer()
    const photoId = randomUUID()
    const path = `${id}/${photoId}.jpg`
    const thumb = `${id}/${photoId}_t.jpg`
    await admin.storage.from('photos').upload(path, image, { contentType: 'image/jpeg' })
    await admin.storage.from('photos').upload(thumb, image, { contentType: 'image/jpeg' })
    const { error: photoError } = await admin.rpc('register_photo', {
      p_user: id,
      p_path: path,
      p_thumb_path: thumb,
      p_blur: 'data:,',
      p_width: 1080,
      p_height: 1350,
      p_force_status: 'approved',
    })
    if (photoError) throw photoError
  }
}

async function ledger(userId: string, kind: 'star' | 'boost') {
  const { data } = await admin
    .from('credit_ledger')
    .select('delta, ref')
    .eq('user_id', userId)
    .eq('kind', kind)
    .like('ref', 'referral:%')
  return data ?? []
}

// Role queries skip the hidden copy React keeps while a streamed section is being revealed.
function progress(page: Page) {
  return page.getByRole('region', { name: 'Your invites', exact: true })
}

function stat(page: Page, label: string) {
  return progress(page).locator('dl > div').filter({ hasText: label }).locator('dd')
}

function notification(page: Page, title: string) {
  return page.getByRole('link', { name: new RegExp(`^${title}`) })
}

test('invite link: a friend signs up, finishes onboarding and both get rewarded', async ({
  page,
  browser,
  baseURL,
}) => {
  const inviterEmail = uniqueEmail('inviter')
  const inviterId = await createMember({ email: inviterEmail, name: 'Robin', gender: 'woman', showMe: ['man'] })

  // The inviter copies their link from /invite.
  await signInWithEmail(page, inviterEmail, '/invite')
  await expect(page.getByRole('heading', { name: 'Bring a friend, and you both get 3 stars.' })).toBeVisible()
  const link = await page.getByLabel('Your invite link').inputValue()
  expect(link).toMatch(/\/i\/[a-hjkmnp-z2-9]{10}$/)
  const invitePath = new URL(link).pathname
  await expect(stat(page, 'Joined')).toHaveText('0')

  // A friend opens it on their phone: public, personal and not indexable.
  const friend = await browser.newContext({ ...devices['Pixel 7'], baseURL })
  const friendPage = await friend.newPage()
  const response = await friendPage.goto(invitePath)
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow')
  await expect(friendPage.getByRole('heading', { name: 'Robin invited you to Kismet.' })).toBeVisible()
  await expect(friendPage.getByText('3 stars on Robin')).toBeVisible()
  await expect(friendPage.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const inviteCookie = (await friend.cookies()).find((c) => c.name === 'kismet_invite')
  expect(inviteCookie?.value).toBe(invitePath.slice(3))
  expect(inviteCookie?.httpOnly).toBe(true)

  // They sign up; the server attaches the invite and clears the cookie.
  await friendPage.getByRole('link', { name: 'Join Kismet' }).click()
  await expect(friendPage).toHaveURL(/\/signup/)
  const friendEmail = uniqueEmail('invitee')
  await signUpWithEmail(friendPage, friendEmail)
  const { data: referral } = await admin
    .from('referrals')
    .select('id, invitee_id, status')
    .eq('inviter_id', inviterId)
    .single()
  expect(referral?.status).toBe('pending')
  const inviteeId = referral!.invitee_id!
  expect((await friend.cookies()).some((c) => c.name === 'kismet_invite')).toBe(false)
  expect(await ledger(inviteeId, 'star')).toEqual([])

  // Nothing is paid until onboarding is done. They finish with the pledge.
  await prepareOnboarding(inviteeId, 'Jamie')
  await friendPage.goto('/onboarding')
  await expect(friendPage.getByRole('heading', { name: 'The Kismet pledge' })).toBeVisible()
  await friendPage.getByRole('button', { name: "I'm in" }).click()
  await expect(friendPage).toHaveURL(/\/discover/)

  // Both sides are paid in the database, once each.
  await expect
    .poll(async () => (await admin.from('referrals').select('status').eq('id', referral!.id).single()).data?.status)
    .toBe('rewarded')
  expect(await ledger(inviteeId, 'star')).toEqual([{ delta: 3, ref: `referral:${referral!.id}:invitee` }])
  expect(await ledger(inviterId, 'star')).toEqual([{ delta: 3, ref: `referral:${referral!.id}:inviter` }])

  // The friend sees their welcome stars.
  await friendPage.goto('/invite')
  const welcome = friendPage.getByRole('region', { name: 'Who invited you' })
  await expect(welcome).toContainText('You joined with Robin’s invite')
  await expect(welcome).toContainText('3 stars added to your account.')
  await friendPage.goto('/notifications')
  await expect(notification(friendPage, '3 stars, on Robin')).toBeVisible()
  await friend.close()

  // The inviter sees progress and a notification, never who joined.
  await page.goto('/invite')
  await expect(stat(page, 'Opened your link')).toHaveText('1')
  await expect(stat(page, 'Joined')).toHaveText('1')
  await expect(stat(page, 'Rewarded')).toHaveText('1')
  await expect(progress(page)).toContainText('3 stars earned')
  await expect(progress(page)).toContainText('1 of 10 rewarded invites this month')
  await expect(page.getByText('Jamie')).toHaveCount(0)
  await page.goto('/notifications')
  await expect(notification(page, 'You earned 3 stars')).toBeVisible()

  // When the friend gets verified, the inviter earns a boost.
  await admin.from('profiles').update({ verified_at: new Date().toISOString() }).eq('id', inviteeId)
  await page.goto('/invite')
  await expect(progress(page)).toContainText('1 boost earned')
  expect(await ledger(inviterId, 'boost')).toEqual([{ delta: 1, ref: `referral:${referral!.id}:boost` }])
  await page.goto('/notifications')
  await expect(notification(page, 'You earned a boost')).toBeVisible()

  // Admins see the referral on the member page and in the leaderboard.
  const adminEmail = uniqueEmail('refadmin')
  const adminId = await createMember({ email: adminEmail, name: 'Morgan', gender: 'man', showMe: ['woman'] })
  await admin.from('profiles').update({ role: 'admin' }).eq('id', adminId)
  const desk = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } })
  const deskPage = await desk.newPage()
  await signInWithEmail(deskPage, adminEmail, `/admin/users/${inviterId}`)
  const section = deskPage.getByRole('region', { name: 'Referrals' })
  await expect(section).toBeVisible()
  await expect(section.getByRole('link', { name: /Jamie/ })).toBeVisible()
  await deskPage.goto('/admin/referrals')
  await expect(deskPage.getByRole('row').filter({ hasText: inviterEmail })).toBeVisible()
  await desk.close()
})

test('invite links: unknown codes and your own link', async ({ page }) => {
  await page.goto('/i/zzzzzzzzzz')
  await expect(page.getByRole('heading', { name: 'This invite link doesn’t work.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Join Kismet' })).toBeVisible()

  const email = uniqueEmail('ownlink')
  await createMember({ email, name: 'Avery', gender: 'woman', showMe: ['man'] })
  await signInWithEmail(page, email, '/invite')
  const link = await page.getByLabel('Your invite link').inputValue()
  await page.goto(new URL(link).pathname)
  await expect(page.getByText('This is your invite link.')).toBeVisible()
})
