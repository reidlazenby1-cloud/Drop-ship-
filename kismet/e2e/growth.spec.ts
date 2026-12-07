import { expect, test } from '@playwright/test'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

const slug = () => Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')

async function eventsFor(userId: string, name: string) {
  const { data, error } = await admin.from('events').select('name, props').eq('user_id', userId).eq('name', name)
  if (error) throw error
  return data
}

test('analytics: members log allowlisted events, admins read growth and run experiments', async ({ page }) => {
  // Two members who like each other, match and talk: the triggers record all of it.
  const averyEmail = uniqueEmail('avery')
  const avery = await createMember({ email: averyEmail, name: 'Avery', gender: 'woman', showMe: ['man'] })
  const blake = await createMember({ email: uniqueEmail('blake'), name: 'Blake', gender: 'man', showMe: ['woman'] })
  await admin.from('swipes').insert([
    { swiper_id: avery, target_id: blake, action: 'like' },
    { swiper_id: blake, target_id: avery, action: 'like' },
  ])
  const [userA, userB] = [avery, blake].sort()
  const { data: match, error: matchError } = await admin
    .from('matches')
    .insert({ user_a: userA!, user_b: userB! })
    .select('id')
    .single()
  if (matchError) throw matchError
  await admin.from('messages').insert({ match_id: match.id, sender_id: avery, body: 'Tacos this week?' })
  await admin.from('messages').insert({ match_id: match.id, sender_id: blake, body: 'Always.' })
  expect(await eventsFor(avery, 'like')).toHaveLength(1)
  expect(await eventsFor(avery, 'match')).toHaveLength(1)
  expect(await eventsFor(avery, 'first_message')).toHaveLength(1)
  expect(await eventsFor(blake, 'first_reply')).toHaveLength(1)

  // The member's own events: only the allowlist, only as themselves.
  await signInWithEmail(page, averyEmail, '/discover')

  const accepted = await page.request.post('/api/events', {
    data: { events: [{ name: 'push_prompt', props: { outcome: 'shown' } }] },
  })
  expect(accepted.status()).toBe(202)
  expect(await accepted.json()).toEqual({ accepted: 1 })
  expect(await eventsFor(avery, 'push_prompt')).toEqual([
    { name: 'push_prompt', props: { outcome: 'shown', source: 'client' } },
  ])

  const serverOnly = await page.request.post('/api/events', {
    data: { events: [{ name: 'subscription_started', props: { tier: 'select' } }] },
  })
  expect(serverOnly.status()).toBe(400)
  const badProps = await page.request.post('/api/events', {
    data: { events: [{ name: 'paywall_view', props: { reason: 'likes', tier: 'free', user_id: blake } }] },
  })
  expect(badProps.status()).toBe(400)
  const crossSite = await page.request.post('/api/events', {
    headers: { Origin: 'https://evil.example' },
    data: { events: [{ name: 'push_prompt', props: { outcome: 'granted' } }] },
  })
  expect(crossSite.status()).toBe(403)

  // Opening /premium directly records a paywall view through the beacon.
  const beacon = page.waitForResponse((r) => r.url().endsWith('/api/events') && r.request().method() === 'POST')
  await page.goto('/premium')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect((await beacon).status()).toBe(202)
  await expect
    .poll(async () => (await eventsFor(avery, 'paywall_view')).map((e) => e.props))
    .toContainEqual({ reason: 'premium', tier: 'free', source: 'client' })

  // Admin: the Growth dashboard.
  const adminEmail = uniqueEmail('growth-admin')
  const adminId = await createMember({ email: adminEmail, name: 'Root', gender: 'woman', showMe: ['man'] })
  await admin.from('profiles').update({ role: 'admin' }).eq('id', adminId)
  await page.context().clearCookies()
  await signInWithEmail(page, adminEmail, '/admin/growth')

  await expect(page.getByRole('heading', { name: 'Growth', level: 1 })).toBeVisible()
  await expect(page.getByText('First match within 72 hours of onboarding')).toBeVisible()
  await expect(page.getByRole('img', { name: /By weekly sign-up cohort/ })).toBeVisible()
  const funnel = page.getByRole('list', { name: 'Activation funnel' })
  await expect(funnel.getByRole('meter')).toHaveCount(8)
  await expect(funnel.getByRole('meter', { name: 'Matched' })).toBeVisible()
  await expect(page.getByRole('img', { name: /Liquidity per day/ })).toBeVisible()
  await expect(page.getByRole('img', { name: /Like Gini by week/ })).toBeVisible()
  await expect(page.getByRole('table', { name: 'Retention by weekly sign-up cohort' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'MRR by tier' })).toBeVisible()
  const paywall = page.getByRole('table', { name: /Paywall views/ })
  await expect(paywall.getByRole('rowheader', { name: 'Premium page' })).toBeVisible()

  await page.getByRole('button', { name: 'View as table' }).first().click()
  await expect(page.getByRole('table', { name: 'North star by weekly sign-up cohort' })).toBeVisible()
  await page.getByRole('button', { name: 'Last 7 days' }).click()
  await expect(page).toHaveURL(/\/admin\/growth\?days=7/)
  await expect(page.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute('aria-pressed', 'true')

  // Admin: experiments. Create one running, expose a member, pause it; create a draft and delete it.
  const name = `e2e_${slug()}`
  const draft = `e2e_draft_${slug()}`
  try {
    await page.getByRole('link', { name: 'Experiments' }).click()
    await expect(page.getByRole('heading', { name: 'Experiments', level: 1 })).toBeVisible()
    const form = page.getByRole('form', { name: 'New experiment' })
    await form.getByLabel('Name').fill(name)
    await form.getByLabel('Variants').fill('control, treatment')
    await form.getByLabel('Hypothesis and notes').fill('Warmer paywall copy lifts checkout starts.')
    await form.getByLabel(/Start right away/).check()
    await form.getByRole('button', { name: 'Create experiment' }).click()
    await expect(form.getByRole('status')).toHaveText(`Saved ${name}.`)
    const card = page.getByRole('article', { name })
    await expect(card.getByText('Running', { exact: true }).first()).toBeVisible()

    // Same name again is refused rather than overwriting it.
    await form.getByLabel('Name').fill(name)
    await form.getByRole('button', { name: 'Create experiment' }).click()
    await expect(form.getByRole('alert')).toContainText('already exists')

    const { data: variant } = await admin.rpc('get_experiment_variant_for', { p_user: avery, p_experiment: name })
    expect(['control', 'treatment']).toContain(variant)
    await page.reload()
    await expect(card.getByText('1 member exposed')).toBeVisible()
    await expect(
      card
        .getByRole('row', { name: new RegExp(`^${variant}`) })
        .getByRole('cell')
        .first(),
    ).toHaveText('1')

    await card.getByRole('switch', { name: `Pause ${name}` }).click()
    await expect(card.getByText('Paused', { exact: true })).toBeVisible()
    const { data: paused } = await admin.rpc('get_experiment_variant_for', { p_user: avery, p_experiment: name })
    expect(paused).toBeNull()

    await form.getByLabel('Name').fill(draft)
    await form.getByRole('button', { name: 'Create experiment' }).click()
    const draftCard = page.getByRole('article', { name: draft })
    await expect(draftCard.getByText('Draft', { exact: true })).toBeVisible()
    await draftCard.getByText('Use it in code, or edit').click()
    page.once('dialog', (dialog) => void dialog.accept())
    await draftCard.getByRole('button', { name: 'Delete draft' }).click()
    await expect(draftCard).toHaveCount(0)
  } finally {
    // Shared local database: leave no experiments behind.
    await admin.from('events').delete().eq('name', 'experiment_exposure').eq('props->>experiment', name)
    await admin.from('experiments').delete().in('name', [name, draft])
  }
})
