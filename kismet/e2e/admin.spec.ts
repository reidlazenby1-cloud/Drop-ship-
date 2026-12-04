import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import { admin, createMember } from './admin'
import { signInWithEmail, uniqueEmail } from './helpers'

test('admin: non-admins are bounced, admins moderate photos and see metrics', async ({ page }) => {
  const memberEmail = uniqueEmail('notadmin')
  await createMember({ email: memberEmail, name: 'Casey', gender: 'woman', showMe: ['man'] })
  await signInWithEmail(page, memberEmail, '/discover')
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/discover/)

  // A member with a photo waiting in the private review bucket.
  const ownerName = `Pending ${Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')}`
  const owner = await createMember({ email: uniqueEmail('pending'), name: ownerName, gender: 'man', showMe: ['woman'] })
  const img = await sharp({ create: { width: 1080, height: 1350, channels: 3, background: '#2f6feb' } })
    .jpeg()
    .toBuffer()
  const pid = randomUUID()
  const path = `${owner}/${pid}.jpg`
  const thumb = `${owner}/${pid}_t.jpg`
  await admin.storage.from('photo-review').upload(path, img, { contentType: 'image/jpeg' })
  await admin.storage.from('photo-review').upload(thumb, img, { contentType: 'image/jpeg' })
  await admin.rpc('register_photo', {
    p_user: owner,
    p_path: path,
    p_thumb_path: thumb,
    p_blur: 'data:,',
    p_width: 1080,
    p_height: 1350,
    p_force_status: 'pending',
  })
  const publicUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${path}`
  expect((await fetch(publicUrl)).status).not.toBe(200)

  const adminEmail = uniqueEmail('admin')
  const adminId = await createMember({ email: adminEmail, name: 'Root', gender: 'woman', showMe: ['man'] })
  await admin.from('profiles').update({ role: 'admin' }).eq('id', adminId)
  await page.context().clearCookies()
  await signInWithEmail(page, adminEmail, '/admin')

  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await expect(page.getByText('Monthly recurring revenue')).toBeVisible()
  await expect(page.getByRole('img', { name: /Signups per day/ })).toBeVisible()

  await page.goto('/admin/photos')
  const tile = page.getByRole('listitem').filter({ has: page.getByAltText(`Pending photo from ${ownerName}`) })
  await expect(tile).toBeVisible()
  await tile.getByRole('button', { name: 'Approve photo' }).click()
  await expect(tile).toHaveCount(0)
  await expect.poll(async () => (await fetch(publicUrl)).status).toBe(200)

  await page.goto(`/admin/users?q=${encodeURIComponent(ownerName)}`)
  await expect(page.getByRole('link', { name: new RegExp(ownerName) })).toBeVisible()
})
