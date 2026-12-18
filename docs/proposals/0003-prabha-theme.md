# Proposal 0003 — `prabha`: the प्राजक्तप्रभा design architecture as an Akshar theme

|                |                                                                                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Status**     | Accepted and implemented (2026-12-18). P1–P6 decided as recommended (§9); deviations in §13                                                                                                                                                      |
| **Date**       | 2026-12-05                                                                                                                                                                                                                                       |
| **Depends on** | [0001](./0001-visual-polish-with-oss.md) (§3.1 zero-JS transitions, §3.2 fonts, §3.6 no-JS interactivity, §3.10 porting rules) · [0002](./0002-writer-selectable-appearance.md) (§3.1 theme resolver, §3.3 palettes and fonts, §3.6 CI matrix)   |
| **Source**     | प्राजक्तप्रभा (`D:\projects\MarathiBytes`, live at `prajaktacreations11.github.io/prajakta-prabha/`), MIT. Cited as **[REF]** in `tech-stack.md`.                                                                                                |
| **Touches**    | new `src/themes/prabha/`, `src/lib/theme/contract.ts` (additive), `src/lib/content/`, `src/lib/seo/`, `src/lib/search/`, every route in `src/pages/` (strings selection), `docs/theme-contract.md`, `spec.md` §7, tests, `.lighthouserc.cjs`, CI |

## 1. Problem

Akshar was built as the engineering successor to प्राजक्तप्रभा. `tech-stack.md`
calls it **[REF]** throughout. It kept [REF]'s lessons: Markdown in git, a
browser CMS for a non-technical writer, and first-class Devanagari. It threw
away [REF]'s tooling: an SPA, React, Tailwind, shadcn/ui and Google Fonts.
Those were the right engineering calls (ADR-7, spec §11).

**The visual layer went out with the tooling.** [REF]'s design lived in
Tailwind classes and React components. When those were rejected, nothing
replaced the _design decisions_ inside them. Side by side, the result is
plain: [REF] reads as a crafted, personal publication; Akshar's default theme
reads as a document.

This proposal brings back [REF]'s **design architecture** as a new Akshar
theme, `prabha`. That means its layouts, component anatomy, surface and
elevation model, buttons, badges, pills, motion vocabulary and page
composition. It does **not** bring back [REF]'s _brand_: no saffron hue 27,
no fixed font choices, no hardcoded author. Colour and type stay with the
writer's chosen palette and font pairing (0002). `prabha` has to look
deliberate with **every** palette Akshar ships.

## 2. What प्राजक्तप्रभा is, in detail

### 2.1 Architecture (for context, not for porting)

| Aspect     | [REF]                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Rendering  | Client-rendered React 18 SPA, `wouter` routing, `index.html` with an empty `<div id="root">`                                 |
| Content    | `client/src/content/{poetry,articles,ukhane}/*.md`, loaded with `import.meta.glob(..., { eager: true })` into the JS bundle  |
| Styling    | Tailwind 3 + `@tailwindcss/typography`, shadcn/ui primitives (`button`, `card`, `badge`, `input`), HSL tokens in `index.css` |
| Icons      | `lucide-react` (UI), `react-icons/si` (WhatsApp, X)                                                                          |
| Fonts      | Google Fonts: Inter, Noto Sans Devanagari, Tiro Devanagari Marathi, Mukta, many weights                                      |
| SEO        | `useDocumentMeta` client-side; `scripts/prerender-posts.ts` writes per-post HTML for crawlers; RSS script; no sitemap        |
| Deep links | `404.html` → query-string redirect → `history.replaceState` in `index.html`                                                  |
| CMS        | Decap CMS + a Cloudflare Worker OAuth proxy                                                                                  |
| Weight     | 396 KB JS (126 KB gzip), 7.7 KB CSS gzip                                                                                     |
| Tests      | None                                                                                                                         |

None of this is ported. Akshar already solves each of these better. It is
listed so the reader can see the line between the _design_ (§2.2–2.6, ported)
and the _engineering_ (left behind).

### 2.2 Page composition

**Home** (`HomePage.tsx`), top to bottom:

1. **Masthead** (inside the header): social icon row (top right), site title as
   a large display-serif wordmark in the brand colour, a two-line tagline
   (greeting + a line in the writer's language), centred.
2. **Navigation bar**: section tabs as ghost buttons, with the active tab as a
   filled "secondary" pill. On the right: an archive button and a search input
   with a magnifier icon. Mobile: a hamburger that opens a stacked menu.
3. **Spotlight carousel**: a deliberately _narrower_ column (`max-w-3xl`)
   than the rest of the page (`max-w-6xl`), 16:9, the 3 most recent posts'
   covers, a bottom gradient with the title as caption, arrows, pill-shaped
   dot indicators, and a crossfade with a slight scale-in plus a slow Ken Burns
   zoom.
4. **Browse by tag**: a centred display heading, a centred cloud of pill-shaped
   tags, and a "view the full archive by year →" link.
5. **Latest content**: a display heading, then a 2-column card grid with
   pagination (Previous · Page n of N · Next).
6. **About**: a centred display heading, then a large card containing a 2-column
   grid: rounded portrait with shadow | bio (writer's language, larger) + bio
   (second language, muted) + a primary "Contact me" button with a mail icon.
7. **Follow band**: a full-width tinted band (`bg-muted/30`), a heading and
   subheading, and a 3-column grid of social cards. Each card has an icon in a
   tinted circle, the platform name, a description and a full-width outline
   "Follow" button.
8. **Footer**: a tinted band with a top border, a centred RSS pill (icon +
   label) and a copyright line.

Also on every page: a floating circular **scroll-to-top** button that fades,
rises and scales in after 300 px of scroll.

**Post page** (`PostPage.tsx`), reading column `max-w-3xl`:

1. Ghost "← Back to {section}" button.
2. Section badge.
3. Large display-serif title.
4. Meta row: calendar icon + date, clock icon + reading time, tag pills, all
   wrapping.
5. Hero image: full column width, max 500 px tall, `object-fit: cover`,
   rounded.
6. Body: `prose-lg`, paragraph spacing, display-serif sub-headings.
7. **Share card**: a card with a share icon and heading, and three outline icon
   buttons (Facebook, X, WhatsApp).
8. **More from {section}**: 2 cards in a 2-column grid.
9. **Latest everywhere**: 2 more cards, newest from any section.

**Listing pages** (section, tag, search, archive) share one skeleton: ghost
"← Back to Home" button, large display heading (tag page: tag icon + tag), a
muted count line ("5 posts"), then the 2-column card grid. Archive groups by
year under bordered year headings. Empty states are centred, with an icon, a
line of help and a fallback tag cloud.

### 2.3 Component anatomy

**Content card** (`ContentCard.tsx`), the most important component:

```
┌──────────────────────────────┐  rounded-xl, 1px card border, card surface,
│        16:9 cover image      │  shadow-sm; whole card has hover elevation;
│   (zooms to 1.05 on hover)   │  image zooms inside overflow:hidden
├──────────────────────────────┤
│ [SECTION BADGE]              │  header, p-6
│ Title, up to 2 lines, turns  │  text-xl→2xl semibold, hover → brand colour
│ brand colour on hover        │
│ Excerpt, clamped to 3 lines, │  muted, relaxed leading
│ muted…                       │
│ 📅 25 नोव्हेंबर, 2020         │  footer: icon + localised date
│ (tag) (tag) (tag)            │  pill tags, wrapping
└──────────────────────────────┘
```

**Buttons** (`ui/button.tsx`). Variants:

- `default`: filled brand;
- `secondary`: neutral fill, used for the active nav item;
- `outline`: hairline border on the current surface;
- `ghost`: transparent, used for nav and back links.

Sizes: `sm`, `default` (min-height 36 px), `lg` (40 px, wide padding),
`icon` (36 × 36). Every variant has gap-2 icon spacing, `rounded-md` and the
**elevation overlay** on hover and press (§2.4).

**Badges** (`ui/badge.tsx`): `rounded-md`, `text-xs` semibold, with
`secondary` (neutral fill) for the section badge and `outline` for tags. Tag
pills turn the badge into `rounded-full px-4 py-1.5`, with hover and press
elevation.

**Input**: 36 px tall, `rounded-md`, 1px input border, a focus ring with
offset, and a magnifier icon inset on the left.

**Card**: `rounded-xl`, 1px border, card surface, `shadow-sm`. Used for
content cards, the About block, social cards and the share block.

### 2.4 Surfaces and elevation: the core idea worth keeping

[REF] has a small, coherent **surface ladder** and an **elevation-by-overlay**
interaction model:

| Level   | [REF] token                | Used for                                     |
| ------- | -------------------------- | -------------------------------------------- |
| Page    | `--background`             | the canvas                                   |
| Band    | `bg-muted/30`              | follow band, footer: full-width tinted bands |
| Card    | `--card` + `--card-border` | every card: slightly lifted from the page    |
| Popover | `--popover`                | (menus; barely used)                         |
| Tint    | `bg-primary/10`            | icon circles on social cards                 |

**Elevation overlay.** Instead of a hover colour per component, an `::after`
layer on top of the element gets a translucent wash:

- hover → `rgba(0,0,0,.03)`;
- press → `rgba(0,0,0,.08)`;
- in dark mode, the same in white.

One rule makes _every_ interactive surface (buttons, pills, cards, icon links)
respond the same way, on any background colour. This is the reason [REF]
feels consistent. It's also palette-agnostic by construction, which is exactly
what a multi-palette Akshar theme needs.

### 2.5 Motion vocabulary

| Interaction           | [REF]                                                        |
| --------------------- | ------------------------------------------------------------ |
| Hover / press         | elevation overlay (instant wash), shadow grows on cards      |
| Card image            | `scale(1.05)` on hover                                       |
| Title link            | colour → brand on hover                                      |
| Carousel slide change | opacity + `scale(1.05 → 1)`, 700 ms ease-out                 |
| Carousel active slide | Ken Burns `scale(1 → 1.08)` over 1.4 × the autoplay interval |
| Carousel dots         | inactive 6 px dot → active 24 px pill, width transition      |
| Scroll-to-top         | opacity + `translateY(12px) scale(.9)` → rest, 250 ms        |
| Header                | hides when scrolling down, reappears when scrolling up (JS)  |
| Page load             | (guidelines only) staggered card fade-in, not implemented    |

### 2.6 Typography roles

Three roles, independent of which fonts fill them:

- **Display** (Tiro Devanagari Marathi): wordmark, page titles, section
  headings, post sub-headings.
- **Body/UI** (Noto Sans Devanagari, then Inter): everything else.
- **Scale**:
  - wordmark 36 → 60 px;
  - page title 36 → 48 px;
  - section heading 24 → 36 px;
  - card title 20 → 24 px;
  - body 16 px, post body 18 px with leading 1.8 (for Devanagari);
  - meta 14 px.

### 2.7 What _not_ to port (defects found in [REF])

| Defect                                                                                                                       | Why it matters                                                                |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `<meta name="viewport" … maximum-scale=1>`                                                                                   | Blocks pinch-zoom on some browsers: WCAG 1.4.4 failure                        |
| Card and hero images use `alt={title}`                                                                                       | Alt text should describe the image, not repeat the heading (WCAG 1.1.1)       |
| Two separate links per card (image + title) to the same URL                                                                  | Duplicate tab stops and screen-reader noise                                   |
| Carousel auto-advances and pauses only on mouse hover                                                                        | WCAG 2.2.2: no keyboard/touch pause; motion can't be stopped                  |
| Carousel's first slide is `loading="lazy"`                                                                                   | The LCP image waits; it showed as a grey box in testing                       |
| Section badge is `uppercase tracking-wide` regardless of script                                                              | Letter-spacing breaks the shirorekha join in Devanagari; uppercase is a no-op |
| Fixed header measured with `ResizeObserver` and a `--header-height` padding hack                                             | Takes about 200 px of a phone screen; layout shift on load                    |
| "Contact me" is a `<button>` that sets `window.location`                                                                     | Navigation should be a link (middle-click, copy, no JS)                       |
| `console.log` in carousel and About; placeholder social URLs; scaffold 404 ("did you forget to add the page to the router?") | Leftovers, not design                                                         |
| Bilingual headings hardcoded in JSX ("माझ्याबद्दल (About Me)")                                                               | Belongs in the strings table, per language                                    |
| `hover-elevate` CSS copied from a project template whose licence isn't stated in the repo                                    | Re-implement the _technique_ from scratch (§4.2); don't copy that CSS         |

## 3. Principles for `prabha`

1. **Structure from [REF], identity from the writer.** Layout, anatomy,
   surfaces, motion and composition come from [REF]. Hue, fonts, scale and
   radius come from the active palette and font pairing (0002). The theme
   defines **no colour literals and no font names**.
2. **One accent, used with discipline.** [REF]'s real colour lesson isn't
   "saffron". It's that _one_ hue marks identity everywhere: wordmark, icons,
   active states, hover titles, tints. `prabha` does the same with whatever
   `--color-accent` the palette provides.
3. **Derived, not added, colours.** Bands, tints, hairlines and elevation
   washes are computed from contract tokens with `color-mix()`. That way they
   follow light/dark mode and every palette automatically, and contrast tests
   can reason about them (§8).
4. **Zero JavaScript on reading pages.** Every [REF] behaviour gets a CSS or
   HTML replacement (§6), or is dropped with a reason.
5. **Data-driven sections, not config switches.** A home section appears when
   its data exists: no author avatar means no portrait, fewer than 2 covers
   means no carousel, no social links means no follow band. That adds no new
   settings for the writer to understand.
6. **Port, don't paste.** Follow 0001 §3.10: React/Tailwind becomes `.astro` +
   plain CSS (ADR-7), shadcn recipes are rewritten as CSS classes, and the
   MIT notice is kept.

## 4. The design system, translated

### 4.1 Tokens: what the theme consumes and derives

`prabha` reads only the contract tokens (`docs/theme-contract.md`), plus one
**optional** new one, and derives the rest in `src/themes/prabha/tokens.css`:

```css
:root {
  /* Optional display face (0002 §3.3.1 already allows "one optional display
     face for headings"). Presets that don't set it fall back to the UI face. */
  --_display: var(--font-display, var(--font-ui));

  /* Surface ladder (§2.4), derived from the palette */
  --_band: color-mix(in oklab, var(--color-surface) 45%, var(--color-bg));
  --_card: var(--color-surface);
  --_hairline: color-mix(in oklab, var(--color-border) 35%, transparent);
  --_tint: color-mix(in oklab, var(--color-accent) 12%, var(--color-surface));

  /* Elevation washes (§4.2): text colour at low alpha works on any surface,
     light or dark, without a separate dark-mode rule */
  --_wash-1: color-mix(in srgb, var(--color-text) 4%, transparent);
  --_wash-2: color-mix(in srgb, var(--color-text) 9%, transparent);

  /* Shadows, also from the text colour so they read in dark mode */
  --_shadow-sm: 0 1px 2px color-mix(in srgb, var(--color-text) 8%, transparent);
  --_shadow-lg: 0 10px 24px -8px color-mix(in srgb, var(--color-text) 22%, transparent);

  /* Radius ladder from the preset's single --radius */
  --_r-control: var(--radius); /* buttons, inputs, badges */
  --_r-card: calc(var(--radius) * 2); /* cards, hero, carousel */
  --_r-pill: 999px; /* tag pills, dots, scroll-to-top */

  /* Layout widths (theme-private) */
  --_container: 72rem; /* [REF] max-w-6xl */
  --_narrow: 48rem; /* [REF] max-w-3xl: reading column + spotlight */
}
```

- **Contract cost:** one optional token, `--font-display`, documented in
  `docs/theme-contract.md`. No preset has to change. Existing presets
  without it render headings in their UI face.
- **Private names:** the `--_` prefix marks theme-private variables. A
  helper's `tokens` override in `site.config.ts` targets contract tokens
  only, so private names can change without breaking anyone.
- **Spacing:** comes from the preset's `--space-1…6` (Utopia-fluid once 0001
  §3.3 lands). [REF]'s Tailwind steps map closely:

  | [REF] step | [REF] value | Preset token              | Token value       |
  | ---------- | ----------- | ------------------------- | ----------------- |
  | `p-6`      | 1.5 rem     | `--space-4`               | 1.5 rem           |
  | `gap-8`    | 2 rem       | `--space-4` / `--space-5` | 1.5 rem / 2.5 rem |
  | `py-16`    | 4 rem       | `--space-6`               | 4 rem             |

### 4.2 Elevation overlay, re-implemented

A fresh implementation of the technique, not [REF]'s CSS:

```css
.elevate {
  position: relative;
  isolation: isolate;
}
.elevate::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: transparent;
  transition: background-color var(--duration-fast) var(--ease);
}
.elevate:hover::after {
  background: var(--_wash-1);
}
.elevate:active::after {
  background: var(--_wash-2);
}
```

Applied to buttons, pills, icon links, cards and social cards.

- **No interference:** it sits above content but has `pointer-events: none`,
  so it never blocks clicks.
- **Focus is separate:** focus stays a visible 2 px `--color-accent` outline
  with offset (spec §10). The wash is not a focus indicator.

### 4.3 Components (all `.astro`, zero JS)

| `prabha` component          | From [REF]                               | Notes                                                                                                                                                                                                                                                                                                                                          |
| --------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button.astro`              | `ui/button.tsx`                          | Renders `<a>` when given `href`, `<button>` otherwise. Variants `primary · secondary · outline · ghost`, sizes `sm · md · lg · icon`. Min-height 2.25 rem; `icon` 2.25 rem square, with a 44 px hit area via padding on touch (`@media (pointer: coarse)`).                                                                                    |
| `Badge.astro`               | `ui/badge.tsx` + `CategoryBadge`         | `secondary` (section) and `outline`. Uppercase and tracking applied **only** under `:lang(en)` and other Latin languages, never on Devanagari (§2.7).                                                                                                                                                                                          |
| `TagPill.astro`             | `TagPill.tsx`                            | Real link to `tag.href` (from the contract, never built by hand), pill radius, `.elevate`.                                                                                                                                                                                                                                                     |
| `Card.astro`                | `ui/card.tsx`                            | Slot-based surface: `--_card`, `--_hairline` border, `--_r-card`, `--_shadow-sm`.                                                                                                                                                                                                                                                              |
| `PostCard.astro` (replaced) | `ContentCard.tsx`                        | Anatomy of §2.3. **One link** (the title) stretched over the card with `::after`, so the whole card is clickable with one tab stop. Tag pills sit above it (`position: relative; z-index: 1`). Image `alt` comes from `cover.alt`, never the title. Hover: wash + `--_shadow-lg` + image `scale(1.05)`. 2-line/3-line clamps via `line-clamp`. |
| `CoverPlaceholder.astro`    | design_guidelines "placeholder strategy" | A post with no cover gets a **typographic placeholder**: a `--_tint` → `--_band` gradient with the title's first grapheme cluster set large in `--_display`. It takes no image bytes. Grapheme split at build time with `Intl.Segmenter`, so `क्ष` stays whole, never `क`. Keeps the grid even when a poet never uploads images.               |
| `Masthead.astro`            | `Header.tsx` (top half)                  | Wordmark (`site.title`, `--_display`, `--color-accent`, fluid `clamp()` size), tagline, social icon row from `site.author.links`. **In normal flow, not fixed** (P5).                                                                                                                                                                          |
| `NavBar.astro`              | `Header.tsx` (bottom half)               | Sticky. Section tabs are ghost buttons, with `aria-current` styled as the secondary pill. Archive button. Search is a plain `<form action={searchHref} method="get">` with `name="q"`: it works with no JS and lands on `/search/?q=…`. Mobile: `<details>`/`<summary>` disclosure (0001 §3.6).                                                |
| `Spotlight.astro`           | `HeroCarousel.tsx`                       | §6.1.                                                                                                                                                                                                                                                                                                                                          |
| `TagCloud.astro`            | `TagCloud.tsx`                           | Centred, wrapping pills.                                                                                                                                                                                                                                                                                                                       |
| `AuthorCard.astro`          | `AboutSection.tsx`                       | 2-column card: `site.author.avatar` (rounded, shadow) + `site.author.bio` + primary **link** button to the first `mailto:` in `author.links`, and a secondary link to the About page if one exists.                                                                                                                                            |
| `FollowBand.astro`          | `SocialMediaSection.tsx`                 | Full-width `--_band`. One card per `author.links` entry that maps to a known network (§4.4), icon in a `--_tint` circle, outline "Follow" link button.                                                                                                                                                                                         |
| `ShareCard.astro`           | `PostPage.tsx` share block               | Plain outbound links from `post.share` (§7.2): no `window.open`, no JS.                                                                                                                                                                                                                                                                        |
| `BackLink.astro`            | the ghost "← Back to …" buttons          | Ghost button with arrow icon; target and label passed in.                                                                                                                                                                                                                                                                                      |
| `MetaRow.astro`             | post meta row                            | Calendar + date, clock + reading time, tag pills, wrapping with `gap`.                                                                                                                                                                                                                                                                         |
| `Footer.astro`              | `SiteFooter.tsx`                         | `--_band` + top hairline, RSS pill (icon + label), copyright, "built with" line from strings.                                                                                                                                                                                                                                                  |
| `ToTop.astro`               | `ScrollToTop.tsx`                        | §6.3.                                                                                                                                                                                                                                                                                                                                          |

### 4.4 Icons

[REF] uses `lucide-react` and `react-icons`. `prabha` uses **inline SVG
from the same open-source sets**, at build time:

- **UI icons from Lucide** (ISC): search, menu, x, arrow-left, arrow-up,
  calendar, clock, tag, mail, rss, share-2, chevron-left, chevron-right,
  search-x.
- **Brand icons from Simple Icons** (CC0): instagram, youtube, facebook, x,
  whatsapp. Lucide has been removing brand icons, and Simple Icons is the
  maintained public-domain source for them.
- **Delivery:** stored as a small SVG folder at `src/themes/prabha/icons/`,
  with each set's licence file next to it. An `Icon.astro` component inlines
  the SVG with `aria-hidden="true"`; the accessible name sits on the link or
  button.
- **Mapping links to networks:** a pure, theme-local function maps
  `author.links[].url` hostnames to icons (`instagram.com` → instagram). It
  needs no contract change: any link without an icon still renders with its
  label.

See decision P2 for vendoring vs `astro-icon`.

## 5. Page layouts

| Layout (contract) | `prabha` composition                                                                                                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseLayout`      | Masthead (home only, or all pages per P5) · sticky NavBar · `<main>` · Footer · ToTop. Same preset/token/viewTransitions handling as the default theme; reads no new `siteConfig` keys (CLAUDE.md exception unchanged).                     |
| `Home`            | Spotlight → TagCloud section (+ archive link) → "Latest" 2-column card grid (first 12, then a primary "View all" button to the archive, until P6 pagination) → AuthorCard → FollowBand. Each section is skipped when it has no data (§3.5). |
| `Post`            | `--_narrow` column: BackLink to section · Badge · display title · MetaRow · hero (`--_r-card`, max-block-size 31.25 rem, `object-fit: cover`) · body · ShareCard · "More from {section}" (2 cards) · "Latest" (2 cards).                    |
| `SectionIndex`    | `--_container`: BackLink home · display title · muted count · 2-column grid.                                                                                                                                                                |
| `TagIndex`        | Same as section, with a tag icon before the title.                                                                                                                                                                                          |
| `Archive`         | Year groups: display year heading with bottom hairline, 2-column grid per year.                                                                                                                                                             |
| `Search`          | Same skeleton, plus a large search input. Results render as cards (the existing search script outputs card markup instead of list items). Empty state: search-x icon, help line, TagCloud. Still the only page with JS.                     |
| `Page`            | `--_narrow` column inside a Card. For the About page, AuthorCard leads.                                                                                                                                                                     |
| `NotFound`        | Centred Card: display heading, message, primary "Back home" button, TagCloud.                                                                                                                                                               |

Poems keep the poem rhythm from 0001 §3.4 inside the post body; nothing in
`prabha` overrides body typography beyond the reading column.

## 6. [REF] behaviours without JavaScript

### 6.1 Spotlight carousel

- **Structure:** a horizontal list with `scroll-snap-type: x mandatory`, one
  slide per post (the newest 3 with covers), 16:9, `--_r-card`, bottom
  gradient with the caption. Each slide is a link.
  - **Touch:** swipe works everywhere.
  - **Keyboard:** each slide link is focusable, and focusing one scrolls it
    into view.
- **Arrows and dots:** CSS `::scroll-button()` and `::scroll-marker` where
  supported (Chromium today), styled as [REF]'s translucent blurred arrows
  and dot-to-pill markers. Where unsupported they are simply absent; the
  carousel still scrolls.
- **Slide animation:** a view timeline on each slide
  (`animation-timeline: view(inline)`) fades and scales it from
  `opacity .4, scale(1.05)` to `1, 1` as it snaps in. The Ken Burns zoom is a
  slower `scale(1 → 1.08)` on the image on the same timeline. Both go under
  `prefers-reduced-motion: no-preference` and `@supports
(animation-timeline: view())`.
- **Load order:**
  - first slide `loading="eager"` + `fetchpriority="high"` (it is the home
    LCP); the rest lazy;
  - responsive `<Picture>` through `astro:assets` for processed covers.
- **No autoplay.** This is deliberate: autoplay needs JS, and WCAG 2.2.2
  requires a pause control. Recorded as a conscious loss in §10.

### 6.2 Header

The masthead scrolls away naturally and the slim NavBar sticks
(`position: sticky; top: 0`, `--color-bg` with a hairline). That keeps
[REF]'s look at the top of the page and gives back the ~200 px [REF]'s fixed
header takes on phones. Hide-on-scroll-down isn't reproduced. Scroll
direction isn't reliably available to CSS across browsers today; revisit
when `scroll-state()` container queries are broadly supported.

### 6.3 Scroll-to-top

`<a href="#top" class="to-top">` with the arrow-up icon and an accessible
label from strings. It's revealed by a scroll-driven animation
(`animation-timeline: scroll()`) over the first ~300 px, with [REF]'s
`translateY(12px) scale(.9)` → rest. Where scroll timelines aren't supported
it stays hidden: it's a convenience, and Home/End keys and the browser
already cover it. Smooth scrolling is already reset under reduced motion in
`base.css`.

### 6.4 Everything else

| [REF] (JS)                               | `prabha`                                                          |
| ---------------------------------------- | ----------------------------------------------------------------- |
| Mobile menu `useState`                   | `<details>`/`<summary>`                                           |
| Search box `setLocation`                 | `<form method="get" action="/search/">`                           |
| Share `window.open(...)`                 | `<a href="https://wa.me/?text=…" rel="noopener">`                 |
| "Contact me" `window.location = mailto:` | `<a href="mailto:…">` styled as a button                          |
| Client-side pagination                   | First 12 + "View all" now; static `/page/n/` later (P6)           |
| Page transitions (route change)          | Native view transitions (0001 §3.1), card cover → post hero morph |
| `ScrollRestoration`                      | Not needed: real page loads                                       |

## 7. Core and contract changes (all additive)

`prabha` stays inside the theme boundary (CLAUDE.md): layouts read props only.
Four things [REF] shows need data the contract doesn't provide yet. Each is
**optional** in the contract, so the default theme keeps working unchanged.
Together they're a minor contract version bump (ADR-6).

### 7.1 Related and latest posts on `PostFull`

```ts
related?: PostSummary[]; // same section, newest first, excluding this post (max 2)
latest?: PostSummary[];  // newest across all sections, excluding this post and `related` (max 2)
```

Computed in `src/pages/[section]/[slug].astro` with a pure helper in
`src/lib/content/related.ts` (unit-tested). This is within spec §8's
"same-section + shared-tag lists cover it"; similarity scoring stays FUTURE.

### 7.2 Share links on `PostFull`

```ts
share?: { network: 'whatsapp' | 'facebook' | 'x' | 'email'; label: string; href: string }[];
```

Built in `src/lib/seo/share.ts` from `canonicalUrl` and title, so the theme
never builds a URL (contract rule 2).

- **Off-switch:** a feature flag `features.share` (default `true`) turns the
  links off.
- **Privacy:** plain outbound links make no request until clicked and carry
  no tracking parameters (spec §14, §16).
- **Networks:** see decision P3.

### 7.3 UI strings selected by language

Today a route imports one `strings` table from the theme. `prabha` ships
`en` and `mr`, and the core picks one:

- **Contract:** a theme's `strings.ts` may export
  `stringsFor(language: string): UIStrings` in addition to the default
  export.
- **Selection:** routes call it with `siteConfig.language`, falling back to
  the default export. That's a 1-line change per route, and the same ~10
  routes the 0002 resolver touches anyway.
- **New keys:** `prabha` adds theme-specific strings in its own typed table,
  read inside layouts through `site.language` (already a `SiteMeta` prop):
  - "Back to {x}", "More from {x}", "Latest";
  - "Share this", "Follow", "About", "Contact";
  - "{n} posts", "Go to top", "Browse by tag", "View the full archive".
- **Marathi numbers and dates:** `mr` strings use
  `Intl.NumberFormat('mr')` for counts and reading time ("१ मिनिट वाचन").
  Dates already use `Intl.DateTimeFormat(site.language)`, which gives
  Devanagari digits for `mr`.

### 7.4 Transliterated search (benefits every theme)

Port [REF]'s `transliterate.ts` (casual Devanagari → Latin, MIT) into
`src/lib/search/transliterate.ts`, with tests.

- **Build time:** `search-index.json` gains a `latin` field per entry.
- **Matching:** `match.ts` also checks the query against it at the lowest
  weight, so "bhet" finds भेट.
- **Cost:** transliteration happens at build time, so the reader-side search
  script grows only by the extra comparison. It stays well under the 20 KB
  `/search/` allowance; the existing build-output test enforces that.

### 7.5 Optional token `--font-display`

Documented in `docs/theme-contract.md`. A preset or font pairing may set it;
`prabha` falls back to `--font-ui`. Fits 0002 §3.3.1 ("one optional display
face"). If a catalog web font is used, 0001 §3.2's `var(--font-…)` detection
preloads it with no extra wiring.

## 8. Quality gates

`prabha` passes every gate the default theme passes, run per theme
(0002 §3.6):

- **JS:** 0 KB on every page except `/search/` (existing strict test).
- **CSS:** theme CSS + inlined preset ≤ 20 KB compressed. [REF]'s whole
  Tailwind output is 7.7 KB gzip, so the target is comfortable.
- **Icons:** count toward HTML weight. A new build-output test asserts no
  page exceeds a fixed icon-markup budget (e.g. 6 KB). If it's exceeded,
  switch to one inline `<symbol>` sprite per page with `<use>`.
- **Lighthouse ≥ 95** on home, a post with a cover, a post without one, a
  section page and the archive (`.lighthouserc.cjs` URL list), **for every
  palette** in the CI matrix.
- **Contrast of derived colours:** `presets.test.ts` gains a check that
  `--color-text` on `--_card`, `--_band` and `--_tint`, and
  `--color-accent` (wordmark, large text) on `--color-bg`, meet AA for
  every palette, light and dark.
  - **How:** the test computes `color-mix()` results with the same math (a
    few lines, no dependency).
  - **Why it matters:** a palette that breaks under `prabha` fails CI, not
    the reader.
- **Accessibility:**
  - keyboard walk of the nav, cards, pills, carousel and disclosure menu;
  - one tab stop per card;
  - 320 px reflow and 200% zoom;
  - reduced-motion snapshot (no transforms);
  - `lang` set correctly;
  - no letter-spacing on Devanagari.
- **Same-origin:** no `src`/`href` to a third-party host except the share and
  social **links** (a new build-output test, as in 0001 §3.7).

## 9. Decisions

| #      | Question                                                   | Options                                                                                                        | Recommendation                                                                                                                                           |
| ------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P1** | Does `prabha` become the **shipped default** theme?        | (a) Yes; today's theme stays as `saral` (सरळ, "plain"). (b) No; `prabha` is an alternative.                    | **(a)**, once Phase 4 gates pass. The default is what every new writer sees first. Needs the spec §7 amendment in §10 (C1).                              |
| **P2** | Icon delivery                                              | (a) Vendor ~19 SVGs + licence files. (b) `astro-icon` + `@iconify-json/lucide` + `@iconify-json/simple-icons`. | **(a)**: 19 files beat three packages (spec §14 "small tree"). Revisit if icons exceed ~40.                                                              |
| **P3** | Default share networks                                     | WhatsApp · Facebook · X · email, any subset                                                                    | **WhatsApp, Facebook, X, email.** WhatsApp is how this audience shares (spec persona: "look right in WhatsApp"); email needs no account.                 |
| **P4** | Bilingual section headings ("माझ्याबद्दल (About Me)")      | (a) One language per site. (b) The `mr` table includes the English gloss in parentheses, as [REF] does.        | **(a)**, with (b) available as a one-line edit in the `mr` strings for writers who want it.                                                              |
| **P5** | Masthead on every page or home only                        | (a) Every page (as [REF]). (b) Home only; other pages start with the slim NavBar.                              | **(b)**: on a post the reader came for the text, and the masthead pushes it below the fold on phones. The wordmark still appears small in the NavBar.    |
| **P6** | Static pagination (`/page/2/`) for home, sections and tags | (a) In this proposal. (b) Later, as a core change of its own.                                                  | **(b)**. "First 12 + View all → archive" covers real archives today. Pagination touches routes, sitemap and canonical URLs, and deserves its own change. |

## 10. Conflicts with ADRs and the spec

Verdicts follow 0001 §6: **hard conflict** (needs a document change),
**condition** (complies only if done as stated) or **pass**.

| #       | Rule                                                                                           | What rubs                                                                               | Verdict and resolution                                                                                                                                                                                                                                            |
| ------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C1**  | spec §7: "The default theme is minimal and text-first: single column… no cover image required" | `prabha` is card-based and image-forward                                                | **Hard conflict, only if P1 = (a).** Amend §7: the default theme is _"a card-based publication layout (`prabha`), with `saral` as the minimal text-first alternative"_. "No cover image required" still holds via the typographic placeholder. If P1 = (b), pass. |
| **C2**  | ADR-7: plain CSS, no Tailwind or component library                                             | [REF] is Tailwind + shadcn/ui                                                           | **Pass by conversion.** Classes become plain CSS with nesting and `color-mix()`; shadcn recipes become `.astro` components. No package added.                                                                                                                     |
| **C3**  | spec §11: 0 KB JS on reading pages                                                             | Carousel, mobile menu, scroll-to-top, share, header and pagination are JS in [REF]      | **Pass.** §6 replaces each one. Losses recorded: carousel autoplay, hide-on-scroll header, client-side pagination.                                                                                                                                                |
| **C4**  | spec §11: CSS ≤ 20 KB; post page ≤ 60 KB excluding images                                      | More components, inline SVG icons                                                       | **Condition.** Budget tests (§8) plus the icon-markup budget, with a sprite fallback.                                                                                                                                                                             |
| **C5**  | spec §10: WCAG 2.1 AA, reduced motion, 320 px reflow                                           | Carousel motion, hover zoom, Ken Burns, letter-spacing                                  | **Condition.** No autoplay (WCAG 2.2.2); every transform under `prefers-reduced-motion: no-preference`; tracking only on Latin; real alt text; one link per card; zoom never blocked.                                                                             |
| **C6**  | spec §14/§16: no third-party requests or tracking                                              | Social and share links point at third parties                                           | **Pass.** They're links, not embeds or scripts: no request until clicked, no tracking parameters. Icons are local. The same-origin test allows `<a href>` to external hosts but no `src`.                                                                         |
| **C7**  | ADR-6: versioned theme contract                                                                | `related`, `latest`, `share`, `stringsFor`, `--font-display`                            | **Condition.** All optional and additive: a minor version bump. The default theme ignores them. `docs/theme-contract.md` is updated in the same change.                                                                                                           |
| **C8**  | 0002 / spec §7: any palette × any font pairing × any theme must work                           | Derived surfaces could fail contrast on some palette                                    | **Condition.** The derived-colour contrast test (§8) runs for every palette under `prabha`; a failure blocks the merge.                                                                                                                                           |
| **C9**  | ADR-12 (MIT) and 0001 §3.10 step 5 (keep the credit)                                           | Design from [REF] (MIT), recipes from shadcn/ui (MIT), Lucide (ISC), Simple Icons (CC0) | **Pass, with duties.** `src/themes/prabha/LICENSE` carries the [REF] and shadcn/ui MIT notices; icon folders carry the ISC and CC0 texts; credits in `docs/themes.md`. [REF]'s `hover-elevate` CSS is _not_ copied (licence unclear, §2.7).                       |
| **C10** | CLAUDE.md: theme reads props only; `BaseLayout` exception list                                 | Masthead needs author links and title; share needs URLs                                 | **Pass.** All come through `SiteMeta`/`PostFull` props; `BaseLayout` reads no new `siteConfig` keys.                                                                                                                                                              |
| **C11** | spec §8: computed "related posts" is FUTURE                                                    | "More from {section}"                                                                   | **Pass.** Same-section lists are explicitly allowed; no similarity scoring.                                                                                                                                                                                       |
| **C12** | 0001 §3.5 / base.css note: no entrance animation on main content (LCP)                         | [REF] guidelines suggest a staggered card fade-in on load                               | **Pass by not adopting it.** Dropped; motion is interaction- and scroll-driven only.                                                                                                                                                                              |

## 11. Phasing

| Phase                           | Scope                                                                                                                                                                                              | Exit criteria                                                                                                                                    |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **0 — Prerequisites**           | 0002 §3.1 theme resolver (`@theme` alias). §7.3 `stringsFor` in routes. Theme scaffold `src/themes/prabha/` with LICENSE and credits.                                                              | `theme: prabha` builds (a copy of the default layouts); all existing tests green for both themes                                                 |
| **1 — Design system**           | `tokens.css` (§4.1), elevation (§4.2), Button, Badge, TagPill, Card, Icon + vendored icons, Masthead, NavBar with `<details>` menu, Footer, ToTop. Derived-colour contrast test.                   | Every page renders in `prabha` chrome; 0 KB JS; CSS ≤ 20 KB; contrast test green for all palettes                                                |
| **2 — Listings**                | PostCard + CoverPlaceholder, grids, Home (TagCloud, Latest, AuthorCard, FollowBand), SectionIndex, TagIndex, Archive, Search results as cards, NotFound.                                           | Lighthouse ≥ 95 on listing URLs per palette; one tab stop per card; 320 px reflow                                                                |
| **3 — Post page**               | §7.1 related/latest, §7.2 share (+ `features.share`), Post layout with MetaRow, hero, ShareCard, related grids; `mr` strings with Marathi numerals.                                                | Unit tests for `related.ts`, `share.ts`; build-output test for share links and same-origin rule; Lighthouse ≥ 95 on posts with and without cover |
| **4 — Spotlight and search**    | Spotlight (§6.1) with scroll markers and view-timeline motion; §7.4 transliterated search.                                                                                                         | Home LCP image eager + high priority; reduced-motion check; "bhet" finds भेट in a test; `/search/` JS < 20 KB                                    |
| **5 — Default switch (if P1a)** | Rename `default` → `saral`, set `prabha` as schema default, spec §7 amendment (C1), docs (`docs/themes.md`, `docs/theme-contract.md`, `docs/configuration.md`), screenshots per palette in the PR. | Full CI matrix green for both themes × all palettes                                                                                              |

Phases 1–4 can each ship as their own PR; `prabha` stays opt-in until Phase 5.

## 12. Out of scope

- [REF]'s colour palette and font choices. A warm palette or a Tiro/Noto font
  pairing may be proposed later as a preset under 0002 §3.3.1, on its own
  merits.
- Migrating प्राजक्तप्रभा's content into Akshar (a separate importer or a
  manual move; both use Markdown with frontmatter).
- Static pagination (P6), carousel autoplay, a theme-level dark/light toggle
  (palettes already follow `prefers-color-scheme`).
- Any React, Tailwind or client-side routing in Akshar.

## 13. Implementation notes (2026-12-18)

P1–P6 were decided as recommended: `prabha` is the default and the old
theme is `saral`; icons are vendored; share links are WhatsApp, Facebook,
X and email; one language per site; the masthead is home-only; pagination
is deferred. All phases landed in one change rather than five PRs. Where
the build differs from the text above:

- **`--_accent-ink`** (new derived token). The §8 contrast gate failed
  `ol` (light saffron accent on a card) and would have failed the icons in
  tinted circles. Accent-coloured text and icons on surfaces now use the
  accent mixed 25% toward the text colour; the wordmark keeps the pure
  accent, which passes on the page background for every preset.
- **Reading cards sit on `--color-bg`.** `ujala`'s link colour is 4.4:1
  on its surface. The Page layout's card keeps the page colour (shape from
  border and shadow), so body links stay on the pair presets already audit.
- **Card icons are CSS masks.** Calendar and clock repeat on every card;
  as inline SVG they grew the archive by ~0.5 KB per post. They're now
  `mask-image`s inlined once into the stylesheet, and the icon budget is a
  flat 6 KB per page whatever the post count.
- **Theme resolver only.** The `@theme` alias from 0002 §3.1 is in;
  0002's `appearance.yml` and independent palette/font choice are not
  (still 0002's own scope). CI builds both themes (`AKSHAR_THEME=saral`
  for the second build) rather than a theme × palette Lighthouse matrix;
  every palette is covered for `prabha` by the derived-contrast unit test.
- **`--font-display`** is set (to the serif stack) in `kagad`, `shahi` and
  `ol`, the three serif-bodied presets, giving headings [REF]'s
  display-serif role; the others fall back to their UI face.
- **Search results** are cards without covers (the index carries no
  images), and the search page reads `?q=` so the NavBar's GET form lands
  on results.
