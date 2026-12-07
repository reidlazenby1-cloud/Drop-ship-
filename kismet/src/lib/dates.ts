export type DobParts = { month: string; day: string; year: string }

/** Parses MM/DD/YYYY parts into an ISO date, or returns an error code. */
export function parseDob(parts: DobParts, today: Date = new Date()): { iso: string; age: number } | { error: string } {
  const month = Number(parts.month)
  const day = Number(parts.day)
  const year = Number(parts.year)
  if (!month || !day || !year || parts.year.length !== 4) return { error: 'Enter your full birthday.' }
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { error: "That date doesn't exist." }
  }
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  let age = today.getFullYear() - year
  const m = today.getMonth() + 1 - month
  if (m < 0 || (m === 0 && today.getDate() < day)) age--
  if (age < 0 || year < today.getFullYear() - 100) return { error: "That birthday doesn't look right." }
  return { iso, age }
}

export function formatDob(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
