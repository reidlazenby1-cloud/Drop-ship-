import 'server-only'
import { Resend } from 'resend'
import { brand, SITE_URL } from '@/config/brand'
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
  const from = optionalServerEnv('EMAIL_FROM') ?? `${brand.name} <hello@spotter.local>`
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

function layout({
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
  return `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#0b0b0c;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0c;padding:40px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#151517;border-radius:20px;border:1px solid #26262a;">
<tr><td style="padding:28px 32px 0 32px;"><div style="font-size:20px;font-weight:900;letter-spacing:2px;color:#d4ff3a;text-transform:uppercase;">${esc(brand.name)}</div></td></tr>
${imageUrl ? `<tr><td style="padding:24px 32px 0 32px;"><img src="${esc(imageUrl)}" width="96" height="120" alt="" style="display:block;border-radius:16px;object-fit:cover;border:3px solid #d4ff3a;"></td></tr>` : ''}
<tr><td style="padding:20px 32px 0 32px;"><h1 style="margin:0;font-size:28px;line-height:1.15;color:#f5f5f0;font-weight:900;">${esc(heading)}</h1>
<p style="margin:12px 0 0 0;font-size:15px;line-height:1.6;color:#a1a1a8;">${esc(body)}</p></td></tr>
<tr><td style="padding:28px 32px 32px 32px;"><a href="${esc(ctaUrl)}" style="display:inline-block;background:#d4ff3a;color:#0b0b0c;font-size:16px;font-weight:800;text-decoration:none;padding:14px 28px;border-radius:999px;">${esc(cta)}</a></td></tr>
</table>
<p style="margin:20px 0 0 0;max-width:480px;font-size:12px;line-height:1.6;color:#52525b;">You're getting this because ${esc(reason)}. <a href="${esc(unsubscribeUrl)}" style="color:#71717a;">Turn these off</a> or manage email in <a href="${esc(SITE_URL)}/settings" style="color:#71717a;">Settings</a>.<br>${esc(brand.legalEntity)}</p>
</td></tr></table></body></html>`
}

export function matchEmail(input: { name: string; matchId: string; imageUrl: string | null; unsubscribeUrl: string }) {
  const url = `${SITE_URL}/matches/${input.matchId}`
  const heading = `You and ${input.name} are a superset.`
  return {
    subject: `New match: ${input.name} spotted you back`,
    html: layout({
      preheader: `You matched with ${input.name}. Say something better than "hey".`,
      heading,
      body: `You spotted each other. Send the first message while it's hot. Openers that mention their prompts get the most replies.`,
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
      preheader: 'Open Spotter to read it. We never put messages in emails.',
      heading,
      body: 'Open Spotter to read and reply. For your privacy we never include message text in emails.',
      cta: 'Open chat',
      ctaUrl: url,
      imageUrl: input.imageUrl,
      unsubscribeUrl: input.unsubscribeUrl,
      reason: 'you have message emails turned on',
    }),
    text: `${heading}\n\nRead it on Spotter: ${url}\n\nTurn off message emails: ${input.unsubscribeUrl}`,
  }
}
