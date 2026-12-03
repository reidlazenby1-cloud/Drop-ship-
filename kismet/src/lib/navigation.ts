/** Client-safe version of safeNext: same-site relative paths only. */
export function safeNextClient(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  return next
}
