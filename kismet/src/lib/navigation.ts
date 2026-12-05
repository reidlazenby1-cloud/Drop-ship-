/** Client-safe version of safeNext: same-site relative paths only. */
export function safeNextClient(next: string | null | undefined, fallback: string): string {
  // Relative paths only. Browsers strip tabs and newlines from URLs, so "/\t/evil.com" would become
  // "//evil.com": reject control characters and whitespace as well as "//" and "/\".
  if (!next || !/^\/(?![/\\])/.test(next) || /[\s\u0000-\u001f\u007f]/.test(next)) return fallback
  return next
}
