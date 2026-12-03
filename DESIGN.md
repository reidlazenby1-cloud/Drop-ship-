# Meridian design system (v2, "Nocturne")

The site should feel like the work of a top independent studio: confident, editorial, quiet. It should never look like a template. Every page follows this document.

## Concept

**Meridian: where the world's great watches meet.** The name comes from the prime meridian, the line that time is measured from. Three motifs carry the idea; use them deliberately, not everywhere:

- **Live time.** Watch drawings show the visitor's real local time, with a sweeping seconds hand (`WatchRender.live(el)`). Clocks for client cities ("Concierge in every time zone").
- **Coordinates and indices.** Small technical labels set in mono: `51°28′38″N · 0°00′05″W`, section indices `(01)`, lot-style numbers `No. 014`, references `Ref. 126610LN`.
- **The line.** Hairline 1px rules structure layouts like an auction catalogue or a technical drawing. Use space and rules, not boxes or shadows.

## Palette

| Token | Value | Use |
|---|---|---|
| `--ink` | `#0B0B0C` | Dark sections, body text on light |
| `--ink-2` | `#141416` | Raised dark surfaces (cards on dark) |
| `--ink-3` | `#1D1D20` | Hover on dark |
| `--paper` | `#F3F0EA` | Light page background |
| `--bone` | `#E8E3D9` | Media backgrounds behind watches on light |
| `--white` | `#FBFAF7` | Inputs, rare highlights |
| `--line` | `rgba(11,11,12,.12)` | Hairlines on light |
| `--line-dark` | `rgba(243,240,234,.13)` | Hairlines on dark |
| `--muted` | `#6B665E` | Secondary text on light |
| `--muted-dark` | `#8E897F` | Secondary text on dark |
| `--brass` / `--brass-2` | `#B08D57` / `#CDAE78` | The only accent. Use it sparingly: indices, live dots, one word |

The rhythm alternates dark (`.section.dark`) and light sections. The hero and the vintage band are dark; product grids are light.

## Type

- `--serif`: **Instrument Serif** (400 normal and italic). For display only, from 28px up. Headlines run large and tight: `line-height .92–1.02`, `letter-spacing -.02em`. Put a single italic phrase in `<em>`, for example "One *meridian*."
- `--sans`: **Geist** (300/400/500/600). For UI and body copy at 14–17px, line-height 1.6.
- `--mono`: **Geist Mono** (400/500). For labels, references, indices, prices in tables, live time and coordinates. Use 11–12px, uppercase, `letter-spacing .06–.1em`.
- Scale classes: `.t-hero` is clamp(64px, 11vw, 184px); `.t-1` is clamp(48px, 7vw, 112px); `.t-2` is clamp(38px, 4.8vw, 76px); `.t-3` is clamp(26px, 2.6vw, 40px). All of them sit on top of `.display`.
- Never use Cormorant or Inter in new CSS. The SVG renderer keeps them internally for dial text.

## Shared components (provided by `assets/css/styles.css` and `assets/js/app.js`)

- `.wrap`: max 1440px with `--pad` gutters.
- `.section`, `.section.dark`, `.section.bone`, `.section.tight`.
- `.label` is mono and small uppercase, muted. Add `.label.brass` for the accent. `.idx` renders a section index such as `(01)` in brass mono.
- Section heads: `.sec-head`, containing `.idx` + `h2.display.t-2` + optional `.aside` (link or text). They use a top hairline, the index on the left and the title spanning the rest.
- Buttons:
  - `.btn` is a pill, solid ink, 52px high; the fill slides on hover.
  - `.btn.light` is solid paper, for dark sections. `.btn.ghost` is an outline in currentColor. `.btn.sm` is 42px high.
  - `.link-arrow` is a text link with a hairline underline and an arrow.
- Motion:
  - `.reveal` fades and rises when scrolled into view.
  - A `[data-stagger]` parent reveals its `.reveal` children in sequence.
  - `.lines` is a headline whose `<span class="ln"><span>…</span></span>` lines slide up from a mask when it gets `.in`. It is revealed like `.reveal`, so give it both classes.
  - Easing is `--ease: cubic-bezier(.16,1,.3,1)`. Durations run .7–1.2s.
  - Everything respects `prefers-reduced-motion`.
- `.marquee > .marquee-track` is an infinite horizontal scroll. Put the content in twice; the track animates -50%.
- `.grain` adds a subtle film-grain overlay to a dark section; it uses `position:relative` and a pseudo-element.
- Cards:
  - `App.card(w)` is the standard product card: bone media, mono reference line, serif name and price.
  - `App.card(w, { dark: true })` is for dark sections; you can also just place it inside `.section.dark`.
  - Don't restyle `.card` in page CSS. If something is missing, ask for it in your report.
- Header: `<body data-header="overlay">` makes the header transparent with light text over a dark hero, then solid after scrolling. Without the attribute it is solid paper.
- Watches:
  - `App.placeholder(w, view)` returns a lazy-rendered element, then you call `App.hydrate(root)`.
  - `App.art(w, { title: true })` returns the SVG string immediately.
  - `WatchRender.live(container)` animates the hands of every watch inside the container to the current time, and returns `stop()`.
  - `App.live(container)` is the same call.
- Prices: always use `App.price(w.price)`. Never hardcode prices. Rolex is temporarily a flat $515 through `SITE.priceOverride` in `config.js`.

## Rules

- Self-hosted assets only: no CDNs, Google Fonts or external scripts.
- No brand logos or official brand or retailer photographs. Watches are shown as our SVG renders, or as licensed photos from `photos.js`.
- Don't invent facts: no showroom addresses, founding year, awards, press quotes or client counts. Keep the "independent, not affiliated" disclaimer.
- Accessibility:
  - Visible focus.
  - Text contrast of at least 4.5:1, including muted text on dark.
  - Every interactive element is a real `<a>` or `<button>`.
  - Decorative SVG gets `aria-hidden`.
- Responsive: check at 1440, 1024, 768 and 390 wide. No horizontal scrolling at 390.
- Performance: render watches lazily. Animate only `transform` and `opacity`.
