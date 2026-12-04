/** Bump when the Terms, Privacy Policy or Guidelines change. Feeds the pages' "Last updated" line and the sitemap. */
export const LEGAL_UPDATED_ISO = '2026-12-02'

export const LEGAL_UPDATED = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
  new Date(`${LEGAL_UPDATED_ISO}T00:00:00Z`),
)
