import 'server-only'
import { brand, SITE_URL } from '@/config/brand'
import type { OutgoingEmail } from '@/lib/server/email'
import { sendEmail } from '@/lib/server/email'
import { FRAUD_REPORTING_LINKS as FRAUD_REPORTING } from './reporting'
import type { AdminSupabase } from '@/lib/supabase/admin'
import {
  automationLine,
  CATEGORY_LABELS,
  DECISION_LABELS,
  groundLine,
  REDRESS,
  type ModerationStatement,
} from './statements'

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

function layout(input: {
  preheader: string
  heading: string
  paragraphs: string[]
  list?: string[]
  cta: string
  ctaUrl: string
  footer: string
}) {
  const p = (text: string) =>
    `<p style="margin:12px 0 0 0;font-size:15px;line-height:1.6;color:#5e5553;">${esc(text)}</p>`
  const list = input.list?.length
    ? `<ul style="margin:12px 0 0 0;padding-left:20px;font-size:15px;line-height:1.6;color:#5e5553;">${input.list
        .map((item) => `<li style="margin:4px 0;">${esc(item)}</li>`)
        .join('')}</ul>`
    : ''
  return `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#fbf8f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(input.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f6;padding:40px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;border:1px solid #ece6e3;">
<tr><td style="padding:28px 32px 0 32px;"><div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:600;color:#e11d52;">${esc(brand.name)}</div></td></tr>
<tr><td style="padding:20px 32px 0 32px;"><h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;color:#1a1416;font-weight:600;">${esc(input.heading)}</h1>
${input.paragraphs.map(p).join('\n')}${list}</td></tr>
<tr><td style="padding:28px 32px 32px 32px;"><a href="${esc(input.ctaUrl)}" style="display:inline-block;background:#e11d52;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:999px;">${esc(input.cta)}</a></td></tr>
</table>
<p style="margin:20px 0 0 0;max-width:480px;font-size:12px;line-height:1.6;color:#7a706e;">${esc(input.footer)}<br>${esc(brand.legalEntity)}</p>
</td></tr></table></body></html>`
}

/**
 * The fraud-ban notice. Says who was removed, that they may have used a false identity, never to send
 * money, and how to report to the FTC and FBI. Legally required, so there is no unsubscribe.
 */
export function fraudNoticeEmail(input: {
  to: string
  name: string
  interaction: 'matched' | 'messaged'
}): OutgoingEmail {
  const how = input.interaction === 'messaged' ? 'chatted with' : 'matched with'
  const heading = `A safety notice about ${input.name}`
  const paragraphs = [
    `You recently ${how} ${input.name} on ${brand.name}. We've removed their account for fraud.`,
    `${input.name} may have been using a false identity, and may try to contact you on another app, by text or by email.`,
    'Never send money, gift cards, crypto or bank details to anyone you met online, whatever the story.',
  ]
  const list = [
    'If you sent money or shared financial details, call your bank or card provider right away.',
    `Report it to the Federal Trade Commission at ${FRAUD_REPORTING.ftc}.`,
    `Report it to the FBI's Internet Crime Complaint Center at ${FRAUD_REPORTING.ic3}.`,
    `Questions, or more to tell us? Write to ${brand.safetyEmail}.`,
  ]
  const url = `${SITE_URL}/safety#online`
  return {
    to: input.to,
    subject: `Safety notice: ${input.name} was removed from ${brand.name}`,
    html: layout({
      preheader: `${input.name} was removed for fraud. Never send money to someone you met online.`,
      heading,
      paragraphs,
      list,
      cta: 'Read our safety tips',
      ctaUrl: url,
      footer: `You're getting this because the law requires us to tell members who interacted with an account we removed for fraud.`,
    }),
    text: [heading, '', ...paragraphs, '', ...list.map((l) => `- ${l}`), '', `Safety tips: ${url}`].join('\n'),
  }
}

/** A statement of reasons by email, for decisions a member may not be able to sign in to read. */
export function statementEmail(input: { to: string; statement: ModerationStatement }): OutgoingEmail {
  const s = input.statement
  const heading = DECISION_LABELS[s.decision]
  const rows: [string, string][] = [
    ['What we decided', s.summary],
    ['Why', s.facts],
    ['Rule', `${groundLine(s)} (${CATEGORY_LABELS[s.category]})`],
    ['How', automationLine(s)],
    ['Applies to', s.ends_at ? `${s.scope}, until ${new Date(s.ends_at).toUTCString()}` : s.scope],
  ]
  const url = `${SITE_URL}/guidelines`
  return {
    to: input.to,
    subject: `${brand.name}: ${heading.toLowerCase()}`,
    html: layout({
      preheader: s.summary,
      heading,
      paragraphs: [...rows.map(([k, v]) => `${k}: ${v}`), REDRESS],
      cta: 'Read the Community Guidelines',
      ctaUrl: url,
      footer: `You're getting this because we're required to explain moderation decisions about your account.`,
    }),
    text: [heading, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', REDRESS, '', `Community Guidelines: ${url}`].join(
      '\n',
    ),
  }
}

type ClaimedSafetyEmail = {
  id: string
  type: 'safety_notice' | 'moderation'
  data: { name?: string; interaction?: 'matched' | 'messaged' } | null
  email: string | null
  recipient_status: string
  statement: ModerationStatement | null
}

/**
 * Sends queued fraud notices and statement emails. Runs from the email worker before the generic
 * notification emails, so these rows are always claimed by this code.
 */
export async function processSafetyEmails(admin: AdminSupabase) {
  const summary = { claimed: 0, sent: 0, skipped: 0, failed: 0 }
  const { data, error } = await admin.rpc('claim_safety_emails', { p_limit: 50 })
  if (error) throw new Error(error.message)
  const items = (data as unknown as ClaimedSafetyEmail[]) ?? []
  summary.claimed = items.length

  for (const item of items) {
    let email: OutgoingEmail | null = null
    if (item.email && item.type === 'safety_notice' && item.data?.name) {
      email = fraudNoticeEmail({
        to: item.email,
        name: item.data.name,
        interaction: item.data.interaction ?? 'matched',
      })
    } else if (item.email && item.type === 'moderation' && item.statement) {
      email = statementEmail({ to: item.email, statement: item.statement })
    }
    if (!email) {
      await admin.rpc('finish_safety_email', { p_id: item.id, p_status: 'skipped' })
      summary.skipped++
      continue
    }
    const result = await sendEmail(email)
    await admin.rpc('finish_safety_email', { p_id: item.id, p_status: result.ok ? 'sent' : 'failed' })
    if (result.ok) summary.sent++
    else {
      summary.failed++
      console.error('[safety-email] send failed', item.id, result.error)
    }
  }
  return summary
}
