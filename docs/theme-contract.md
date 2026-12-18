# The theme contract

This is the versioned promise spec.md §7 and tech-stack.md ADR-6 describe.
Two themes honor it today — `prabha` (the default) and `saral` (minimal,
text-first), one folder each under `src/themes/` (see
[`docs/themes.md`](./themes.md)) — and it's what any further theme has to
honor, and what makes a **preset** (a much smaller thing — see below) safe
to write without reading any Astro code.

**Version 1.1** (`THEME_CONTRACT_VERSION` in `contract.ts`). Minor versions
only add optional fields; a theme written against 1.0 keeps working.

**The rule:** the core (`src/lib/`, `src/pages/`) owns what pages exist,
what data they get, what URLs they have, and what goes in `<head>`. A
theme owns what they look like. A theme never reads the filesystem, never
parses content, never constructs a URL, and never emits its own SEO tags —
it receives fully-resolved data and renders it. A broken theme produces an
ugly site, never a broken one.

## What a theme must provide

A layout (`.astro` file) for every core route, each consuming _only_ the
documented props below (`src/lib/theme/contract.ts` is the literal source
of truth — this document explains it, that file is authoritative if they
ever disagree):

| Route                | Layout               | Key props                                                                      |
| -------------------- | -------------------- | ------------------------------------------------------------------------------ |
| `/`                  | `Home.astro`         | `site`, `strings`, `posts: PostSummary[]`, `canonicalUrl`, `image?`, `jsonLd?` |
| `/<section>/`        | `SectionIndex.astro` | `site`, `strings`, `section`, `posts`, `canonicalUrl`, `image?`                |
| `/<section>/<slug>/` | `Post.astro`         | `site`, `strings`, `post: PostFull`, `image?`, `jsonLd?`                       |
| `/<slug>/` (pages)   | `Page.astro`         | `site`, `strings`, `page: PageFull`, `image?`                                  |
| `/tags/<tag>/`       | `TagIndex.astro`     | `site`, `strings`, `tag`, `posts`, `canonicalUrl`, `image?`                    |
| `/archive/`          | `Archive.astro`      | `site`, `strings`, `posts` (sorted, newest first), `canonicalUrl`, `image?`    |
| `/search/`           | `Search.astro`       | `site`, `strings`, `tags`, `archiveHref`, `canonicalUrl`                       |
| `/404`               | `NotFound.astro`     | `site`, `strings`, `tags?`                                                     |

**How a route finds its theme.** Routes import `@theme/layouts/<Name>.astro`
and `@theme/strings`, never a theme folder by name. `@theme` is a Vite
alias (`astro.config.mjs`) to `src/themes/<theme.name>/`, so switching
themes is one setting in `site.config.ts`, with no route edits. A theme is
therefore a folder with a `layouts/` directory holding every file in the
table above, and a `strings.ts` (below).

`BaseLayout.astro` wraps all of them: it owns `<html>`, injects the active
preset's CSS and any token overrides, calls the core's `SEOHead` component
(title, canonical, OG/Twitter, JSON-LD — a theme never writes these tags
itself), and renders the header/nav/footer chrome from `site.nav`.

### Added in 1.1 (all optional to use)

| Where        | Field                                     | What it is                                                                                           |
| ------------ | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `SiteMeta`   | `homeHref`, `archiveHref?`, `searchHref?` | Ready-made hrefs, so a layout never writes `"/"` or `"/search/"` itself. Set only when enabled.      |
| `SiteMeta`   | `features.share`                          | Whether `PostFull.share` is filled.                                                                  |
| `SiteMeta`   | `author.avatar`                           | Now already base-path-resolved: use it as an `src` as-is.                                            |
| `PostFull`   | `related?`                                | Up to 2 posts from the same section, newest first, never the post itself.                            |
| `PostFull`   | `latest?`                                 | Up to 2 newest posts from any section, excluding the post and `related`.                             |
| `PostFull`   | `share?`                                  | `{ network, label, href }[]`: plain outbound links (WhatsApp, Facebook, X, email) built by the core. |
| `NotFound`   | `tags?`                                   | Every tag, as a route onward from a dead end.                                                        |
| `strings.ts` | `stringsFor(language)`                    | Required export: the `UIStrings` table for a BCP-47 tag (see below).                                 |
| tokens       | `--font-display`                          | Optional token: a display face for headings. Themes fall back to `--font-ui` without it.             |

## Design tokens

CSS custom properties, defined by a **preset** (`src/presets/*.css`), not
by the theme. A theme's `.astro`/`.css` files reference them via `var(--…)`
and never hardcode a color or a font. The full set, with what each is for:

| Token                                        | Purpose                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `--color-bg`, `--color-surface`              | Page background, and a slightly-different surface (cards, code blocks).                                     |
| `--color-text`, `--color-muted`              | Body text, and secondary/meta text.                                                                         |
| `--color-border`                             | Dividers, input borders — checked at ≥3:1 (WCAG "UI boundary").                                             |
| `--color-primary`, `--color-on-primary`      | The site title, buttons, skip-link — and text that sits on that color.                                      |
| `--color-accent`, `--color-on-accent`        | Focus outlines, the search button, and text on it.                                                          |
| `--color-link`, `--color-link-visited`       |                                                                                                             |
| `--font-sans`, `--font-serif`, `--font-mono` | Raw stacks; `--font-body` and `--font-ui` pick which one is used where.                                     |
| `--font-body`, `--font-ui`                   | Body copy vs. interface chrome (nav, meta, labels) — a preset can point these at different families.        |
| `--font-display` (optional)                  | Headings in themes that use a display face (`prabha`). Unset → the theme falls back to `--font-ui`.         |
| `--text-sm` … `--text-2xl`                   | The type scale.                                                                                             |
| `--leading-body`, `--leading-heading`        | Line height.                                                                                                |
| `--letter-spacing-body`                      | Load-bearing for the Devanagari preset (`ol.css`) — set for the script, not inherited from a Latin default. |
| `--space-1` … `--space-6`                    | The spacing scale.                                                                                          |
| `--radius`                                   | Corner rounding — near-zero for a dense/serious preset, large for a soft one.                               |
| `--measure`                                  | Body-text column width, in `ch` units.                                                                      |

All eleven color pairs above are contrast-checked in CI
(`src/presets/presets.test.ts`) — 4.5:1 for text, 3:1 for the border — for
every preset, in both its default state and its `prefers-color-scheme:
dark` override where it has one. A preset that doesn't pass doesn't merge.

## UI strings

Every piece of interface text — "Home", "Published on…", "N min read", the
search prompt, the 404 message — is a value in `UIStrings`
(`src/lib/theme/contract.ts`), implemented per-theme in `strings.ts`.
That file must export `stringsFor(language)`; routes call it with
`site.config.ts`'s `language`, so a theme that ships several tables picks
the right one with no extra configuration. `prabha` ships English and
Marathi (with Devanagari numerals); `saral` ships English and returns it
for every language. A theme may keep extra, theme-only strings in its own
typed table, chosen inside its layouts by `site.language` — `prabha`'s
`prabhaStrings()` is the example. This is the direct fix for [REF]'s biggest reuse failure — UI
strings hardcoded across a dozen components made it unusable in any other
language without a fork.

## Presets vs. themes

A **preset** is _only_ a token file — no layout, no logic, no UI strings.
Writing one is much lower-stakes than the layout contract above: match the
token list, pass the accessibility test, and it works with the one theme
today and any future theme, because it never touches anything but tokens.
The six shipped presets (`src/presets/`) are also the worked examples for
what "genuinely distinct" means: they span warm/cool, serif/sans,
dense/airy, and light-default/dark-default (spec.md §7's explicit
requirement, so the set doesn't collapse into "six shades of grey").
