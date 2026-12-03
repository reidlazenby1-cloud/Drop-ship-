import { expect, test } from '@playwright/test'
import path from 'node:path'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

test('realtime chat between two matched members', async ({ browser }) => {
  const emailA = uniqueEmail('chata')
  const emailB = uniqueEmail('chatb')
  const a = await createMember({ email: emailA, name: 'Alexis', gender: 'woman', showMe: ['man'] })
  const b = await createMember({ email: emailB, name: 'Bruno', gender: 'man', showMe: ['woman'] })
  const [lo, hi] = a < b ? [a, b] : [b, a]
  const { data: match, error } = await admin.from('matches').insert({ user_a: lo, user_b: hi }).select('id').single()
  if (error) throw error

  const ctxA = await browser.newContext()
  const ctxB = await browser.newContext()
  const pageA = await ctxA.newPage()
  const pageB = await ctxB.newPage()
  await signInWithEmail(pageA, emailA, `/matches/${match.id}`)
  await signInWithEmail(pageB, emailB, `/matches/${match.id}`)

  // Icebreakers built from the other person's prompts.
  await expect(pageA.getByText('Icebreakers')).toBeVisible()
  // Openers can't carry links: the composer warns and blocks sending.
  await pageA.getByLabel('Message').fill('find me at meetalexis.app/hi')
  await expect(pageA.getByText('Links and contact info unlock once they reply.').first()).toBeVisible()
  await expect(pageA.getByRole('button', { name: 'Send', exact: true })).toBeDisabled()
  // Photos are locked until the other person replies.
  await expect(pageA.getByRole('button', { name: 'Photos unlock once they reply' })).toBeDisabled()

  await pageA.getByLabel('Message').fill('Tacos Thursday? I know a place with live music.')
  await pageA.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(pageB.getByText('Tacos Thursday? I know a place with live music.')).toBeVisible()

  // Typing indicator travels over the private typing channel.
  await pageB.getByLabel('Message').pressSequentially('Haha the one on 6th', { delay: 40 })
  await expect(pageA.getByText('typing…')).toBeVisible()
  await pageB.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(pageA.getByText('Haha the one on 6th')).toBeVisible()

  // Read receipt: B has the thread open, so A's message shows as read.
  await expect(pageA.getByText(/^Read /)).toBeVisible()

  // Reactions sync live (double-tap to heart).
  await pageA.getByText('Haha the one on 6th').dblclick()
  await expect(pageB.getByRole('button', { name: 'Reactions' })).toContainText('❤️')

  // Now that Bruno replied, Alexis can send a photo.
  await expect(pageA.getByRole('button', { name: 'Send a photo' })).toBeEnabled()
  const chooser = pageA.waitForEvent('filechooser')
  await pageA.getByRole('button', { name: 'Send a photo' }).click()
  await (await chooser).setFiles(path.join(__dirname, 'fixtures', 'photo2.jpg'))
  await expect(pageB.getByRole('img', { name: 'Photo' })).toBeVisible({ timeout: 20_000 })

  await ctxA.close()
  await ctxB.close()
})
