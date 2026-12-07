import { brand } from '@/config/brand'
import { PHONE_CANDIDATE, PHONE_MIN_DIGITS, RISK_FLAGS, RISK_PATTERNS, type RiskFlag } from './patterns'

export { RISK_FLAGS, type RiskFlag } from './patterns'

const COMPILED = RISK_PATTERNS.map((p) => ({ ...p, re: new RegExp(p.source) }))
const PHONE_RE = new RegExp(PHONE_CANDIDATE, 'g')

/**
 * The text every detector reads, identical to public.risk_scan_text() in the database: lowercase,
 * accents and apostrophes removed, zero-width characters dropped, whitespace collapsed, padded with one
 * space on each side, and spaced-out single letters joined back up ("w h a t s a p p" -> "whatsapp").
 */
export function scanText(input: string): string {
  const t = input
    .slice(0, 4000)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['\u2018\u2019`\u00b4\u200b\u200c\u200d\u2060\ufeff]/g, '')
    .replace(/[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/g, ' ')
    .trim()
  return ` ${t} `.replace(/(?<= [a-z]) (?=[a-z] )/g, '')
}

/** A run of digits and separators with 10 or more digits (times, dates, heights and prices never get there). */
export function hasPhoneNumber(scanned: string): boolean {
  for (const match of scanned.matchAll(PHONE_RE)) {
    if (match[0].replace(/[^0-9]/g, '').length >= PHONE_MIN_DIGITS) return true
  }
  return false
}

/** The risk flags the database will attach to this message, in canonical order. */
export function scanMessage(text: string | null | undefined): RiskFlag[] {
  if (!text || !text.trim()) return []
  const scanned = scanText(text)
  const found = new Set<RiskFlag>()
  for (const p of COMPILED) if (p.re.test(scanned)) for (const f of p.flags) found.add(f)
  if (!found.has('off_platform') && hasPhoneNumber(scanned)) found.add('off_platform')
  return RISK_FLAGS.filter((f) => found.has(f))
}

/** Which rules matched, for moderators reading the evidence. */
export function explainRisk(text: string | null | undefined): { id: string; flags: RiskFlag[]; note: string }[] {
  if (!text || !text.trim()) return []
  const scanned = scanText(text)
  const hits = COMPILED.filter((p) => p.re.test(scanned)).map(({ id, flags, note }) => ({ id, flags, note }))
  if (hasPhoneNumber(scanned)) hits.push({ id: 'phone', flags: ['off_platform'], note: 'A phone number' })
  return hits
}

/** What the recipient's "Be careful" note says for each flag. */
export const RISK_COPY: Record<RiskFlag, { label: string; tip: string }> = {
  off_platform: {
    label: `Wants to move off ${brand.name}`,
    tip: 'Scammers often push to switch apps early. Keep chatting here until you trust them.',
  },
  money: {
    label: 'Mentions sending money',
    tip: 'Never send money, gift cards or bank details to someone you haven’t met.',
  },
  crypto: {
    label: 'Mentions crypto or investing',
    tip: 'Investment tips from a match are one of the most common romance scams.',
  },
  link: {
    label: 'Contains a link',
    tip: 'Only open links you trust, and never sign in through one.',
  },
}

export function isRiskFlag(value: unknown): value is RiskFlag {
  return typeof value === 'string' && (RISK_FLAGS as readonly string[]).includes(value)
}
