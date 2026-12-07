import { RISK_PATTERNS } from './patterns'
import { RISK_CASES } from './risk-cases'
import { SUGGESTED_OPENERS } from './openers'

/**
 * The SQL copies of the shared safety data, generated from the TypeScript source of truth.
 * parity.test.ts checks that the migration and the pgTAP file contain exactly these blocks; when a
 * pattern, case or opener changes, the failing test prints the block to paste in.
 */

function dollar(tag: string, value: string) {
  if (value.includes(`$${tag}$`)) throw new Error(`"${value}" contains $${tag}$`)
  return `$${tag}$${value}$${tag}$`
}

/** Rows for private.message_risk_patterns, between `-- risk-patterns:start` and `-- risk-patterns:end`. */
export function riskPatternsSql(): string {
  return RISK_PATTERNS.map(
    (p, i) => `  (${i + 1}, '${p.id}', '{${p.flags.join(',')}}', ${dollar('re', p.source)}, ${dollar('note', p.note)})`,
  ).join(',\n')
}

/** One pgTAP assertion per shared case, between `-- risk-cases:start` and `-- risk-cases:end`. */
export function riskCasesSql(): string {
  return RISK_CASES.map(
    (c) =>
      `select is(public.message_risk_flags(${dollar('c', c.text)}), '{${c.flags.join(',')}}'::text[], ${dollar('c', c.text)});`,
  ).join('\n')
}

/** Rows for private.suggested_openers, between `-- suggested-openers:start` and `-- suggested-openers:end`. */
export function suggestedOpenersSql(): string {
  return SUGGESTED_OPENERS.map((line) => `  (${dollar('o', line)})`).join(',\n')
}

/** The text between two marker comments in a SQL file (exclusive), or null when a marker is missing. */
export function sqlBlock(source: string, name: string): string | null {
  const start = source.indexOf(`-- ${name}:start\n`)
  const end = source.indexOf(`-- ${name}:end`)
  if (start < 0 || end < 0 || end < start) return null
  return source.slice(start + `-- ${name}:start\n`.length, end).replace(/\n$/, '')
}
