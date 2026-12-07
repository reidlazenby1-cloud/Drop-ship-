import 'server-only'
import { Resend } from 'resend'
import { actionsCopy, brand, SITE_URL } from '@/config/brand'
import { isProduction, optionalServerEnv } from '@/lib/env'

export type OutgoingEmail = {
  to: string
  subject: string
  html: string
  text: string
  unsubscribeUrl?: string
}

let resend: Resend | null = null

/**
 * Sends through Resend in production. In local development (no RESEND_API_KEY) it delivers to the
 * Supabase Mailpit inbox (MAILPIT_URL) so you can see every email at http://127.0.0.1:54324.
 */
export async function sendEmail(
  email: OutgoingEmail,
): Promise<{ ok: true; id?: string } | { ok: false; error: string }> {
  const from = optionalServerEnv('EMAIL_FROM') ?? `${brand.name} <hello@example.com>`
  const headers: Record<string, string> = {}
  if (email.unsubscribeUrl) {
    headers['List-Unsubscribe'] = `<${email.unsubscribeUrl}>`
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'
  }

  const apiKey = optionalServerEnv('RESEND_API_KEY')
  if (apiKey) {
    resend ??= new Resend(apiKey)
    const { data, error } = await resend.emails.send({
      from,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      headers,
    })
    if (error) return { ok: false, error: error.message }
    return { ok: true, id: data?.id }
  }

  const mailpit = process.env.MAILPIT_URL
  if (mailpit && !isProduction) {
    const match = from.match(/^(.*)<(.+)>$/)
    const res = await fetch(`${mailpit.replace(/\/$/, '')}/api/v1/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: { Email: match ? match[2]!.trim() : from, Name: match ? match[1]!.trim() : brand.name },
        To: [{ Email: email.to }],
        Subject: email.subject,
        HTML: email.html,
        Text: email.text,
        Headers: headers,
      }),
    })
    return res.ok ? { ok: true } : { ok: false, error: `mailpit ${res.status}` }
  }

  return { ok: false, error: 'Email is not configured: set RESEND_API_KEY and EMAIL_FROM.' }
}

/** The shared email shell: brand header, optional photo, heading, one paragraph, button, unsubscribe footer. */
export function layout({
  preheader,
  heading,
  body,
  cta,
  ctaUrl,
  imageUrl,
  unsubscribeUrl,
  reason,
}: {
  preheader: string
  heading: string
  body: string
  cta: string
  ctaUrl: string
  imageUrl?: string | null
  unsubscribeUrl: string
  reason: string
}) {
  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
  return `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#fbf8f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f6;padding:40px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;border:1px solid #ece6e3;">
<tr><td style="padding:28px 32px 0 32px;"><div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:600;color:#e11d52;">${esc(brand.name)}</div></td></tr>
${imageUrl ? `<tr><td style="padding:24px 32px 0 32px;"><img src="${esc(imageUrl)}" width="96" height="96" alt="" style="display:block;border-radius:999px;object-fit:cover;border:3px solid #e11d52;"></td></tr>` : ''}
<tr><td style="padding:20px 32px 0 32px;"><h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:1.2;color:#1a1416;font-weight:600;">${esc(heading)}</h1>
<p style="margin:12px 0 0 0;font-size:15px;line-height:1.6;color:#5e5553;">${esc(body)}</p></td></tr>
<tr><td style="padding:28px 32px 32px 32px;"><a href="${esc(ctaUrl)}" style="display:inline-block;background:#e11d52;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:999px;">${esc(cta)}</a></td></tr>
</table>
<p style="margin:20px 0 0 0;max-width:480px;font-size:12px;line-height:1.6;color:#7a706e;">You're getting this because ${esc(reason)}. <a href="${esc(unsubscribeUrl)}" style="color:#5e5553;">Turn these off</a> or manage email in <a href="${esc(SITE_URL)}/settings" style="color:#5e5553;">Settings</a>.<br>${esc(brand.legalEntity)}</p>
</td></tr></table></body></html>`
}

export function matchEmail(input: { name: string; matchId: string; imageUrl: string | null; unsubscribeUrl: string }) {
  const url = `${SITE_URL}/matches/${input.matchId}`
  const heading = `${actionsCopy.match.title} You matched with ${input.name}.`
  return {
    subject: `New match: ${input.name} liked you back`,
    html: layout({
      preheader: `You matched with ${input.name}. Say something better than "hey".`,
      heading,
      body: `You liked each other. Send the first message while it's fresh. Openers that mention their prompts get the most replies.`,
      cta: `Message ${input.name}`,
      ctaUrl: url,
      imageUrl: input.imageUrl,
      unsubscribeUrl: input.unsubscribeUrl,
      reason: 'you have match emails turned on',
    }),
    text: `${heading}\n\nSend the first message: ${url}\n\nTurn off match emails: ${input.unsubscribeUrl}`,
  }
}

export function messageEmail(input: {
  name: string
  count: number
  matchId: string
  imageUrl: string | null
  unsubscribeUrl: string
}) {
  const url = `${SITE_URL}/matches/${input.matchId}`
  const heading =
    input.count > 1 ? `${input.name} sent you ${input.count} messages` : `${input.name} sent you a message`
  return {
    subject: heading,
    html: layout({
      preheader: `Open ${brand.name} to read it. We never put messages in emails.`,
      heading,
      body: `Open ${brand.name} to read and reply. For your privacy we never include message text in emails.`,
      cta: 'Open chat',
      ctaUrl: url,
      imageUrl: input.imageUrl,
      unsubscribeUrl: input.unsubscribeUrl,
      reason: 'you have message emails turned on',
    }),
    text: `${heading}\n\nRead it on ${brand.name}: ${url}\n\nTurn off message emails: ${input.unsubscribeUrl}`,
  }
}
