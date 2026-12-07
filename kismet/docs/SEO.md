# SEO and the public site

How Kismet's public pages are found, described and shared, and the rules to keep when adding one.

## Public pages

| Path                        | Source                                       | Notes                                              |
| --------------------------- | -------------------------------------------- | -------------------------------------------------- |
| `/`                         | `src/app/(marketing)/page.tsx`               | Organization, WebSite, WebApplication, FAQPage     |
| `/dating`                   | `src/app/(marketing)/dating/page.tsx`        | Hub: cities and intent pages (CollectionPage)      |
| `/dating/[slug]`            | `src/app/(marketing)/dating/[slug]/page.tsx` | City and intent pages from `src/config/dating.ts`  |
| `/guides`, `/guides/[slug]` | `src/app/(marketing)/guides/**`              | Articles from `src/config/guides.ts`               |
| `/safety`, `/guidelines`    | `src/app/(marketing)/…`                      |                                                    |
| `/terms`, `/privacy`        | `src/app/(marketing)/…`                      | Legal text is owned separately; metadata only here |
| `/signup`, `/login`         | `src/app/(auth)/…`                           | Indexable, low priority                            |

Everything else is private (signed-in app, admin, onboarding, API) or deliberately noindex (invite `/i/*` and
share `/s/*` links).

## Metadata

- Build page metadata with `pageMetadata()` from `src/lib/seo.ts`. It sets the title (the root layout adds
  ` · Kismet`), description, canonical URL, Open Graph and X cards.
- A page's `openGraph` replaces the root one wholesale, including the root's file-based share image. So
  `pageMetadata()` names the default card (`/opengraph-image`, `/twitter-image`) explicitly.
- A route with its own `opengraph-image` / `twitter-image` files (the `/dating/[slug]` pages) passes
  `ownImage: true`, otherwise the explicit default would replace its files. Image routes under a route group get a
  hashed URL (for example `/dating/austin/opengraph-image-1q84xw/card`); never hard-code it, let metadata link it.
- Share images are drawn with `ImageResponse`. Its renderer draws SVG shapes but not SVG `<text>`: put labels in
  positioned HTML on top (see `src/components/marketing/dating/share-image.tsx`), and position with `left`/`top`.
- Descriptions: one or two plain sentences, 50 to 160 characters, saying what the page actually covers.
- Pages that must stay out of search but still need good share cards use `pageMetadata({ …, noindex: true })`
  (or `NOINDEX` directly).

## Structured data

- Use the helpers in `src/lib/seo.ts`: `organizationLd`, `websiteLd`, `webPageLd`, `breadcrumbLd`, `faqLd`,
  combined with `jsonLdGraph()` and rendered with `jsonLdScript()` (which escapes `<`).
- Organization and WebSite are referenced by `@id`, so every page can include them without duplicating facts.
- `FAQPage` only for questions and answers that are visible on that page, word for word, in plain text.
- City pages add an `about` City node with coordinates from the app's own city list (GeoNames).

## Crawling

- `src/app/robots.ts` blocks the signed-in areas. When you add a top-level signed-in route, add it there: a unit
  test (`src/lib/seo.test.ts`) fails if any folder in `src/app/(app)` is not blocked.
- Do not block `/i/` or `/s/` in robots.txt. Crawlers and link-preview bots must be able to fetch them to see the
  share card and the noindex. `next.config.ts` also sends `X-Robots-Tag: noindex, nofollow` for both prefixes.
- Previews and staging (`VERCEL_ENV` other than `production`) disallow everything.
- `src/app/sitemap.ts` lists public pages only. Dating and guide entries use each page's `updated` date as
  `lastModified`. The unit test checks every `(marketing)` route, guide and dating page is listed, and that no
  private, invite or share URL is.

## City and intent pages

- Data lives in `src/config/dating.ts`. City facts (GeoNames id, name, state, coordinates, nearby places, the count
  of places within the default distance) come from Kismet's own city list, and `src/config/dating.test.ts` checks
  them against `supabase/migrations/*_cities_data.sql`.
- Content must be true for Kismet and for that city: how Kismet works there, honest launch status, distances. No
  invented venues, neighborhoods, member counts, testimonials or statistics.
- Add an intent page only when its content is genuinely different (its own points, visual and FAQ), not a
  keyword variant of an existing page.
- Pages are fully static (`ensureStatic = 'navigation'` plus `generateStaticParams`), so unknown slugs return a
  real 404. They export `instant = false` because the whole page depends on the slug: a Suspense boundary there
  would turn the 404 into a streamed not-found inside a 200.

## Performance

- The landing hero's headline is server-rendered text and the largest element; keep it that way.
- Animated hero pieces (the Same Page card) reserve their space from the server render and only animate SVG
  geometry, transforms and opacity, so there is no layout shift. Reduced motion shows the final state at once.
- Fonts are self-hosted through `next/font`; share images load the same files from `src/assets/fonts`.

## Checks

- `npm run test` covers `src/lib/seo.test.ts` (helpers, sitemap, robots) and `src/config/dating.test.ts`.
- `e2e/smoke.spec.ts` › "public pages render cleanly" loads every public page on a phone viewport and checks: 200,
  one `h1`, no sideways scroll, no console errors, a description, a canonical URL for the page, one `og:image`,
  no noindex, parseable JSON-LD, and 404s for unknown city and guide slugs.
