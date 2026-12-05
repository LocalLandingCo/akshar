# Proposal 0001 — Visual polish with open-source building blocks

|             |                                                                                                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status**  | Accepted for implementation — D1–D3 decided; D4 settled by a side-by-side in Phase 0                                                                                               |
| **Date**    | 2026-12-05 (decisions recorded the same day)                                                                                                                                       |
| **Touches** | `src/themes/default/`, `src/presets/`, `astro.config.mjs`, `site.config.ts` schema, `tests/build-output.test.ts`, `spec.md` §11, `docs/theme-contract.md`, `docs/configuration.md` |
| **New ADR** | ADR-14 (self-hosted web fonts), and an amendment to how the `viewTransitions` enhancement is delivered                                                                             |

## 1. Problem

With JavaScript off, the default theme reads as plain: system fonts, a fixed
type scale, almost no motion or texture. A writer (and their readers) judge
the whole product on this first impression.

We want a site that looks deliberate and literary **without** giving up what
the mission and spec promise: 0 KB of JavaScript by default, Lighthouse ≥ 95,
no third-party requests, works without JS, WCAG 2.1 AA.

The second goal is **not to hand-build what already exists**. Mature,
permissively licensed tools solve most of this. This document picks them,
says how each fits into the existing architecture, and flags every place
one rubs against an ADR or the spec.

## 2. Principles for adopting a tool

Derived from `mission.md`, `spec.md` §11/§14/§20 and ADR-6/7/11/13:

1. **Build-time only.** A tool may run during `astro build`. Nothing it
   produces may add JavaScript or a third-party request to a reader's page.
2. **Prefer the platform, then Astro, then a dependency, then copied
   values.** If a CSS feature or a built-in Astro API does it, no package.
   If a package is just a set of values (a type scale, an easing curve),
   copy the values with an attribution comment instead of installing it.
3. **Presets stay token-only.** Nothing here may turn a preset into more
   than a CSS file (spec §7, `docs/theme-contract.md`).
4. **Every visual change is judged by the existing gates**: Lighthouse CI,
   the build-output budgets, and the preset contrast tests. A change that
   needs those gates relaxed has to say so explicitly (see §6).

## 3. What we adopt, and how

### 3.1 Native CSS view transitions, replacing `<ClientRouter />` (requirement)

**Status: implemented (Phase 1).** The shared-element "verify first" item
was resolved by not relying on `transition:name` at all: `Cover.astro` sets
`view-transition-name` as an inline style.

**Before:** `theme.viewTransitions: true` rendered Astro's
`<ClientRouter />` in `BaseLayout.astro`. That shipped a client-side router
script on **every** page, which is why the build-output JS test had to be
relaxed to a 20 KB allowance site-wide.

**Proposal:** deliver the same effect with the browser's native
cross-document view transitions — **zero JavaScript**.

Changes:

1. `src/themes/default/layouts/BaseLayout.astro`
   - Remove `import { ClientRouter } from 'astro:transitions'` and its render.
   - When `siteConfig.theme.viewTransitions` is on, inline this alongside
     the preset `<style>` (it can't go in `base.css`, which is a static,
     build-invariant external file — same reasoning as the preset, see
     CLAUDE.md):
     ```css
     @media (prefers-reduced-motion: no-preference) {
       @view-transition {
         navigation: auto;
       }
     }
     ```
2. Shared-element morph (card thumbnail → post hero) keeps using
   `coverTransitionName()` from `src/themes/default/transitions.ts`.
   **Verify first:** whether Astro's `transition:name` directive still emits
   `view-transition-name` without `<ClientRouter />`. If it doesn't, set it
   explicitly: `style={`view-transition-name: ${name}`}` in `Cover.astro`.
3. `tests/build-output.test.ts` — **revert the JS budget to strict**: 0 KB
   on every page except `/search/`, whatever `viewTransitions` is set to.
   Add one assertion: when the flag is on, every page contains
   `@view-transition`; when off, none does. This also closes the test gap
   introduced by the uncommitted change (the 0 KB default was no longer
   being exercised).
4. `src/lib/site-config.schema.ts` — change the default to
   `viewTransitions: z.boolean().default(true)` (decision D1) and reword its
   comment: no longer "a small script, off by default", now "a CSS rule, on
   by default; set `false` to turn it off; browsers without support simply
   navigate normally".
5. `site.config.ts` — drop the now-redundant `viewTransitions: true` line.
6. `docs/configuration.md` — same rewording as the schema; the example
   shows `viewTransitions: false` as the off-switch.

Behaviour:

- Supported in Chromium-based browsers and Safari 18.2+. Other browsers do
  a normal page load — nothing breaks, no polyfill.
- What we lose compared with `<ClientRouter />`: SPA-style persistent
  elements, and its prefetching. Neither is used today.
- A `view-transition-name` must be unique within a page. Each post appears
  once per listing today; any future feature that shows the same post twice
  on one page (e.g. "related posts") must suffix the name.

**Decision D1 — decided:** the feature costs 0 KB, so `viewTransitions`
**defaults to `true`**. The flag stays as an off-switch for writers who want
hard cuts. Reduced-motion users get no animation either way.

### 3.2 Self-hosted web fonts via the Astro Fonts API (new ADR-14)

Typography is the largest lever for a prose/poetry site and the largest
performance risk. The Astro Fonts API (stable in our Astro version) handles
the parts we'd otherwise write by hand: downloading, self-hosting from our
origin, `@font-face` generation, `unicode-range` subsetting, preload hints,
and **metric-matched fallback fonts** (the job fontaine/Capsize do), which
keeps the swap from shifting layout (CLS < 0.05).

**Where the font files come from — decision D2, decided.** The Fonts API
offers providers that fetch at build time (Google, Fontsource, Bunny…) and a
`local` provider. We use the **`local` provider, fed by pinned
`@fontsource` / `@fontsource-variable` npm packages**:

- Installed as devDependencies with exact versions, locked in
  `package-lock.json`, updated by the same dependency bot as everything else.
- The catalog points the `local` provider at the `.woff2` files inside
  `node_modules/@fontsource…/files/`, one entry per subset/weight we use.
- After `npm ci` the build needs no network: builds are reproducible, and no
  commercial font API becomes a build-time dependency.
- Each package ships its own OFL licence text, which covers the licensing
  duty in C6.

Not used: build-time fetch providers, and committing `.woff2` files to the
repo.

**How fonts reach a preset without changing what a preset is:**

1. A font **catalog** lives in the theme (typography is theme-owned "taste",
   ADR-6): `src/themes/default/fonts.ts`, a short list of Fonts API entries,
   each with a `cssVariable` such as `--font-literata`.
2. `astro.config.mjs` registers that catalog.
3. A preset opts in purely in CSS, with system fonts kept as the fallback
   chain:
   ```css
   --font-serif: var(--font-literata), Georgia, serif;
   ```
4. `BaseLayout.astro` already holds the active preset's CSS as a string. It
   renders `<Font cssVariable="…" preload />` only for catalog entries whose
   variable appears in that string. Presets that use no web font ship no
   font bytes.

   **Verify:** that catalog fonts which are registered but not rendered are
   not copied into `dist/`.

**Starting catalog (all SIL OFL):**

| Role                      | Family                                                                                                                                                      | Note                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Latin body (long reading) | Literata _or_ Source Serif 4                                                                                                                                | Variable; one `wght` axis only — drop `opsz`/italics until needed                                       |
| Devanagari body           | **Noto Serif Devanagari** (variable, `@fontsource-variable`) **or Tiro Devanagari Marathi** (static Regular/Italic, `@fontsource`, Marathi-specific design) | Decision D4: picked by a side-by-side on the `पाऊस` post in Phase 0; only the winner enters the catalog |
| Headings (optional)       | Fraunces                                                                                                                                                    | Only if a preset wants a display face; one weight                                                       |

Subsetting uses the Fonts API's `subsets` (`latin`, `devanagari`), which map
to `unicode-range` — a Marathi page never downloads Latin-extended glyphs
and vice versa. Character-level subsetting (`pyftsubset`, glyphhanger) is
**rejected for now** — see conflict C9.

**Rollout:** start with `ol` (the Devanagari-tuned preset) and `kagad` (the
default). Other presets stay on system stacks until each one is
deliberately designed.

### 3.3 Fluid type and spacing scale — Utopia (values only)

[Utopia](https://utopia.fyi) generates a fluid type and spacing scale as
`clamp()` values. **We copy the values, not a package** — the output is
exactly the shape of our existing `--text-*` / `--space-*` tokens, so this is
a value change inside presets, not a contract change.

- Generate per preset (each preset already has its own base size), paste
  into the preset file, and record the Utopia settings URL in a comment so
  the scale can be regenerated.
- Replaces the ad-hoc `clamp()` expressions currently hardcoded in
  `base.css` for the featured and post headings, so the theme references
  tokens only (`docs/theme-contract.md`: "never hardcode").

### 3.4 Literary typography — native CSS, ideas from Tufte CSS

No dependency. Added to `base.css`, all zero-cost:

- `text-wrap: balance` on headings, `text-wrap: pretty` on body paragraphs.
- `font-variant-numeric: oldstyle-nums` in body copy, where the font has
  them; `hanging-punctuation` (Safari-only, harmless elsewhere).
- Optional drop cap on the first paragraph of essays via `::first-letter`,
  behind a token (e.g. `--drop-cap: none | 3`) so presets choose. Off for
  Devanagari presets (a drop cap breaks conjunct shaping).
- **Section breaks:** style Markdown's `---` (`<hr>`) as a centred
  ornament (`hr::after { content: '⁂' }`, the glyph set by a token). No
  content or schema change.
- **Poems get their own rhythm** keyed off the post's section (already part
  of `PostFull`): looser leading, preserved line breaks, stanza spacing,
  optional centring. Exposed as a `data-section` attribute on the article,
  styled in the theme.
- **Sidenotes** (from [Tufte CSS](https://edwardtufte.github.io/tufte-css/),
  MIT): GFM footnotes rendered in the margin on wide screens, inline at the
  bottom on narrow ones — CSS only. Phase 3; borrow the technique, don't
  import the stylesheet.

### 3.5 Motion and texture — native CSS, values from Open Props

- **Easing and shadow values:** the motion tokens already in the
  uncommitted `base.css` can take a couple of curves from
  [Open Props](https://open-props.style) (MIT), copied with attribution.
  Not installed.
- **Reading progress bar** on post pages: a thin, `aria-hidden` bar driven
  by `animation-timeline: scroll()`. Unsupported browsers don't show it;
  hidden under `prefers-reduced-motion`.
- **Paper grain:** a <1 KB inline SVG `feTurbulence` noise as a background
  image, opacity set by a preset token (`--texture-opacity: 0` disables).
  Counts against the 20 KB CSS budget.
- **No entrance animations on above-the-fold content**: they can delay
  Largest Contentful Paint (already documented in `base.css`). Scroll-driven
  reveals (`animation-timeline: view()`) only for below-the-fold list items.

### 3.6 Interactive bits without JavaScript

- Mobile navigation: `<details>`/`<summary>`, or the `popover` attribute.
- Footnote previews (later): `popover` + CSS anchor positioning, with the
  plain footnote link as the no-support fallback.

### 3.7 Guarding performance — extend our own tests, no new tool

`size-limit` was considered and **rejected** (see conflict C8). Instead,
`tests/build-output.test.ts` gains:

- **Font budget:** for each built post page, sum the compressed bytes of
  every `.woff2` it preloads or references, and assert against the font
  budget added to spec §11 (decision D3, §3.8). The existing 60 KB check
  covers HTML + CSS + JS only; fonts are excluded from it.
- **Strict JS:** see §3.1.
- **No third-party origins:** assert every `src`/`href` in served HTML and
  CSS is same-origin (protects the self-hosted-fonts guarantee).

Lighthouse CI (`.lighthouserc.cjs`) is unchanged and stays the final judge.

### 3.8 Spec §11 amendment (decision D3)

Fonts get **their own budget**. The 60 KB total stays, but now covers
HTML + CSS + JS only. The font figure is filled in from Phase 0
measurements, not guessed. Proposed wording for `spec.md` §11:

| Budget                                                    | Target                                                                        |
| --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Total post-page weight excluding images **and web fonts** | ≤ 60 KB (HTML + CSS + JS) — limit unchanged, scope clarified                  |
| **Web fonts per page (compressed `.woff2`)**              | **≤ _N_ KB, set from Phase 0 measurements; 0 KB for presets on system fonts** |

Plus one sentence under the table:

> Web fonts are self-hosted from the site's own origin, loaded with
> `font-display: swap` and metric-matched fallbacks, so they never block
> first paint or shift layout. A preset that uses no web font ships none.

The amendment lands in the same change as the font-budget test, so the spec
and its enforcement never disagree.

### 3.9 Explicitly not adopted

| Tool                                                 | Why not                                                                           |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| Tailwind, Bootstrap, any component library           | ADR-7                                                                             |
| GSAP, AOS, Lenis, any animation library              | Adds reader-side JS for what CSS now does natively                                |
| Polyfills (`scroll-timeline`, view-transition shims) | Reader-side JS; unsupported browsers simply skip the effect                       |
| Google Fonts / Adobe Fonts links at runtime          | spec §11/§14: no runtime third-party requests, no hosted fonts                    |
| `size-limit`, `bundlesize`                           | Extend our existing build-output test instead (C8)                                |
| `pyftsubset`, glyphhanger                            | Python / extra toolchain (C9); `unicode-range` subsets suffice for now            |
| Icon sets (Lucide, Iconoir) as packages              | Nothing needs icons yet; if one does, inline a single SVG with its ISC/MIT notice |

### 3.10 Borrowing from open-source themes — adapt, don't invent

We don't design themes from scratch, and we don't drop whole third-party
themes in either.

**Why a third-party Astro theme can't be installed as-is.** Astro has no
theme standard: an "Astro theme" (AstroPaper and similar) is a complete
starter project with its own routes, content schema, URL scheme and config.
Installing one replaces Akshar's engine rather than skinning it. Many also
ship Tailwind (ADR-7), reader-side JavaScript (spec §11) or Google-hosted
fonts (spec §14), and none carry our Devanagari typography, CMS generation,
importers or budgets.

**What we do instead: port the design into our contract.** When a new theme
or preset is wanted:

1. **Pick a source** with a permissive licence (MIT, ISC, BSD, Apache-2.0):
   Astro themes (e.g. AstroPaper), Hugo themes (e.g. PaperMod — different
   template language, same HTML/CSS ideas), classless stylesheets (e.g.
   Simple.css, Water.css) for defaults. **Read the actual licence file
   before copying anything**; a repo's README isn't the licence.
2. **Take only the look:** markup structure, CSS, spacing and type
   decisions. Leave their routing, data loading, config, JS and build
   tooling behind.
3. **Rewrite into the contract:** layouts consume only the props in
   `src/lib/theme/contract.ts`; every colour, font and size becomes a token
   reference (`var(--…)`); all interface text goes into the theme's
   `strings.ts`; Tailwind classes become plain CSS.
4. **Strip what breaks our rules:** reader-side scripts (or replace them
   with the CSS techniques in §3.1–3.6), external font or CDN links, icon
   fonts.
5. **Keep the credit:** copy the original copyright notice and licence into
   the theme folder (`src/themes/<name>/LICENSE`), credit it in the theme's
   header comment and in `docs/themes.md`.
6. **Pass the same gates as the default theme:** build-output budgets,
   Lighthouse ≥ 95, contrast tests with every preset, keyboard and
   reduced-motion checks, 320 px reflow.

**What goes where.** A different _structure_ (cards vs single column,
author-forward home) is a theme. A different _mood_ (colours, fonts,
density) is a preset. Most borrowed designs are really presets; prefer that,
because a preset costs ~50 lines and no extra audit.

Making the chosen theme selectable by the writer from the CMS is covered in
[proposal 0002](./0002-writer-selectable-appearance.md).

## 4. Phasing

| Phase                       | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Exit criteria                                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **0 — Measure & choose**    | Throwaway branch: wire the Fonts API's `local` provider to the pinned packages (D2). **D4 side-by-side:** render the `पाऊस` post twice, once with Noto Serif Devanagari and once with Tiro Devanagari Marathi, at mobile and desktop widths, in light and dark. Compare conjunct and vowel-sign shaping, rhythm at the preset's line height, and compressed bytes. Record the compressed font bytes per post page for the Latin face and the chosen Devanagari face. Answer the two "verify" items (§3.1, §3.2). | D4 decided, screenshots kept in the PR; font budget _N_ fixed for the §11 amendment (§3.8); both verifications answered      |
| **1 — Zero-JS transitions** | §3.1 in full: CSS rule, `viewTransitions` default `true`, strict JS test                                                                                                                                                                                                                                                                                                                                                                                                                                         | Build-output suite green with JS = 0 KB on all non-search pages; morph works in Chrome and Safari; nothing breaks in Firefox |
| **2 — Type**                | ADR-14 written; spec §11 amended (§3.8); §3.2 for `kagad` + `ol` with the D4 winner; §3.3 Utopia scales; §3.4 text-wrap, numerals, `hr` ornament, poem rhythm; font-budget test                                                                                                                                                                                                                                                                                                                                  | Lighthouse ≥ 95 on all URLs; CLS < 0.05; font budget met; preset contrast tests pass; 200% zoom and 320 px reflow checked    |
| **3 — Texture & extras**    | Paper grain, progress bar, drop caps, sidenotes, `<details>` mobile nav                                                                                                                                                                                                                                                                                                                                                                                                                                          | Same gates; CSS still ≤ 20 KB compressed                                                                                     |

Phase 1 is independent and can ship first — it removes JS rather than
adding anything.

## 5. Decisions

| #   | Question                                                           | Decision                                                                                                             | Where it lands    |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ----------------- |
| D1  | Default `viewTransitions` to `true` now that it costs 0 KB?        | **Yes.** Default `true`; the flag stays as an off-switch                                                             | §3.1, Phase 1     |
| D2  | Where do font files come from?                                     | **`local` provider, fed by pinned `@fontsource` / `@fontsource-variable` npm packages**                              | §3.2, Phase 0     |
| D3  | How are fonts budgeted against spec §11?                           | **Amend §11:** fonts get their own budget, set from Phase 0 measurements; the 60 KB figure stays for HTML + CSS + JS | §3.8, Phase 0 → 2 |
| D4  | Devanagari face: Noto Serif Devanagari vs Tiro Devanagari Marathi? | **Side-by-side on the existing `पाऊस` post during Phase 0**; the winner is recorded in ADR-14                        | §3.2, Phase 0     |

## 6. Conflicts with ADRs and the spec

Each item says whether it's a **hard conflict** (this proposal can't proceed
as written without changing a project document), a **condition** (it
complies only if done a specific way, which this proposal commits to), or a
**pass** (checked, no conflict).

| #       | Rule                                                                                                                                                  | What rubs                                                                                                                                                                                     | Verdict and resolution                                                                                                                                                                                                                                                                                |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C1**  | spec §11 — "Total post-page weight excluding images ≤ 60 KB"                                                                                          | Web fonts aren't images, so they count. Current HTML + CSS leaves roughly 40–45 KB of room. One Latin text face is plausible inside that; a Devanagari variable font almost certainly is not. | **Hard conflict — resolved by amendment (D3).** Spec §11 gains a separate web-font budget, set from Phase 0 measurements; the 60 KB figure is redefined as HTML + CSS + JS (§3.8). The amendment and its test ship together in Phase 2.                                                               |
| **C2**  | spec §11, §14, §20 — no runtime third-party requests, no hosted fonts, no CDN fonts by default                                                        | A web-font tool that links to Google/Adobe at runtime would break this                                                                                                                        | **Condition.** Fonts are self-hosted from our origin by the Fonts API; the new same-origin build test (§3.7) enforces it.                                                                                                                                                                             |
| **C3**  | spec §13 (no single commercial dependency), §14 (supply-chain discipline: small tree, lockfile, clean-checkout CI)                                    | Fetch providers make every build depend on Google's or Fontsource's API being up and unchanged                                                                                                | **Condition — met by D2.** `local` provider from lockfile-pinned `@fontsource` packages; no network at build after `npm ci`. Adds 2–3 devDependencies: list them in ADR-14 the way ADR-13 lists the import pipeline's.                                                                                |
| **C4**  | spec §7 and `docs/theme-contract.md` — "a preset is _only_ a token file"                                                                              | Tying fonts to presets invites a per-preset font manifest, which would change what a preset is                                                                                                | **Condition.** Avoided: presets only reference `var(--font-…)`; detection happens in `BaseLayout` (§3.2). No contract change.                                                                                                                                                                         |
| **C5**  | ADR-6 / CLAUDE.md — theme reads props only; the one sanctioned exception is `BaseLayout` reading `siteConfig.theme.preset` / `.tokens` / `.analytics` | `BaseLayout` now also reads `.viewTransitions` (already true in the uncommitted code), and `astro.config.mjs` would import the theme's font catalog                                           | **Condition, needs doc update.** Both are site-wide theme concerns, the same category as the existing exception. Update CLAUDE.md's exception list; keep the catalog a plain data file with no imports back into the core.                                                                            |
| **C6**  | ADR-12 — MIT license                                                                                                                                  | Fonts are SIL OFL 1.1, not MIT                                                                                                                                                                | **Pass, with a duty.** OFL allows bundling and web serving with any software; keep the OFL text with any committed font files (Fontsource packages already include it) and note it in `README`/ADR-14. Fonts can't be relicensed as MIT.                                                              |
| **C7**  | spec §10 — `prefers-reduced-motion`; reflow at 320 px; 200% zoom                                                                                      | View transitions, scroll-driven animation, `vw`-based fluid type                                                                                                                              | **Condition.** Every animation is wrapped in or reset by reduced-motion (the existing global reset already covers `animation`, `transition`, `scroll-behavior`; view transitions are wrapped explicitly). Utopia's `clamp()` mixes `rem` + `vw` so zoom still scales text — check at 200% in Phase 2. |
| **C8**  | spec §14 (minimal dependency tree), ADR-11 (each test layer has one job)                                                                              | `size-limit` would be a second budget tool next to `tests/build-output.test.ts`                                                                                                               | **Pass by not adopting it.** Budgets stay in layer 2 (§3.7).                                                                                                                                                                                                                                          |
| **C9**  | tech-stack §3 — Node/npm-only developer tooling                                                                                                       | `pyftsubset`/glyphhanger need Python or extra binaries for every contributor                                                                                                                  | **Pass by not adopting it.** `unicode-range` subsets from the Fonts API instead; revisit only if Phase 0 shows they're too large.                                                                                                                                                                     |
| **C10** | ADR-7 — plain CSS, no framework                                                                                                                       | Open Props and Tufte CSS are stylesheets someone might be tempted to install                                                                                                                  | **Pass by not adopting them.** Values and techniques copied with attribution; no package.                                                                                                                                                                                                             |
| **C11** | spec §11 JS row — "0 KB by default; ≤ 20 KB if a theme enhancement is enabled"                                                                        | With §3.1, the only enhancement no longer uses the allowance                                                                                                                                  | **Pass.** Leave the row as-is (it reserves room for a future enhancement); the test enforces 0 KB regardless.                                                                                                                                                                                         |
| **C12** | spec §14 — strict CSP achievable                                                                                                                      | A `style="view-transition-name:…"` attribute (fallback in §3.1) needs inline styles allowed                                                                                                   | **Pass.** The inline preset `<style>` already requires `style-src` to allow inline styles or hashes; nothing new. Prefer the `transition:name` route if it works.                                                                                                                                     |
| **C13** | mission "Content-first… work without JavaScript"; spec §7 "MVP theme is minimal and text-first"                                                       | Ornaments, textures, and featured-story layout move away from minimalism                                                                                                                      | **Pass, as a judgement call.** All of it is token-controlled and can be turned off per preset; text stays the focus. Worth the user's sign-off rather than assuming it.                                                                                                                               |

## 7. Out of scope

- A second theme, and letting the writer choose theme / palette / fonts
  from the CMS: both are in
  [proposal 0002](./0002-writer-selectable-appearance.md). New themes come
  from porting open-source designs (§3.10), not inventing them.
- Any reader-side JavaScript, including a dark-mode toggle (system setting
  only for now).
- Changes to the content model or Markdown pipeline beyond what's already
  rendered (footnotes, `<hr>`).
