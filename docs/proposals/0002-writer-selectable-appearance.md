# Proposal 0002 — Writer-selectable appearance (theme, palette, fonts) from the CMS

|                |                                                                                                                                                                                                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status**     | Accepted for implementation — D5, D6, D7 decided (spec §7 amended)                                                                                                                                                                                                                                  |
| **Date**       | 2026-12-05                                                                                                                                                                                                                                                                                          |
| **Depends on** | [0001](./0001-visual-polish-with-oss.md) (font catalog, view transitions, borrowing rules in §3.10)                                                                                                                                                                                                 |
| **Touches**    | `astro.config.mjs`, every route in `src/pages/`, `src/lib/site-config.schema.ts`, `site.config.ts`, a new `content/settings/appearance.yml`, `src/presets/`, `src/lib/theme/presets.ts`, `src/lib/cms/`, `scripts/generate-cms-config.ts`, CI, `spec.md` §7/§8, `docs/theme-contract.md`, CLAUDE.md |

## 1. Goal

A writer opens the browser editor, goes to **Appearance**, and picks from
short, curated lists:

- **Theme**: the page structure (minimal single column, journal with cards, …)
- **Look**: a preset (one-click starting point: palette + type + spacing)
- **Colours** _(optional)_: a different palette from the curated set
- **Fonts** _(optional)_: a different font pairing from the curated set

They save; the site rebuilds and deploys like any post edit. No file is
edited by hand, no developer is called, and every combination they can pick
is guaranteed accessible and within budget.

## 2. Is this possible in the current architecture?

**Yes.** The core/theme boundary (ADR-6) was built for exactly this: routes
compute fully-resolved props, and a theme only renders them. A theme can't
break SEO, URLs, feeds or search, so letting a writer swap one is safe by
construction. Presets are already token-only CSS chosen at build time.

Three pieces are missing today:

| Gap                                           | Today                                                                                                                        | Effect                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **G1 — No theme resolver**                    | `theme.name` is validated but ignored; every route imports `../themes/default/...` directly (e.g. `src/pages/index.astro:9`) | Setting another theme silently does nothing                                                |
| **G2 — Appearance isn't CMS-editable**        | Theme and preset live in `site.config.ts`, a TypeScript file. Pages CMS and Sveltia edit YAML/JSON/Markdown, not TS          | A writer must edit code to change the look                                                 |
| **G3 — Palette and fonts only move together** | A preset bundles colours, fonts, scale and spacing in one file                                                               | "This look, but with those fonts" needs a raw token override, which is a helper-level task |

## 3. Changes required

### 3.1 Theme resolver (closes G1)

- `astro.config.mjs` adds a Vite alias: `@theme` → `src/themes/<theme.name>/`.
  It already imports `site.config.ts`, so `url` and `base` keep their single
  definition and the theme name gets one too.
- Every route under `src/pages/` changes its imports from
  `../themes/default/layouts/Home.astro` to `@theme/layouts/Home.astro`, and
  likewise for `strings`. That is ~10 one-line edits. Route logic doesn't change.
- **Why an alias and not a registry object:** if every theme were imported
  into a route and one picked at runtime, Astro would pull every theme's CSS
  into each page's module graph, which breaks the 20 KB CSS budget. With the
  alias, only the chosen theme enters the build.
- Unknown theme name: the schema validates against the directories in
  `src/themes/`, and the build fails with the list of valid names (the same
  pattern `loadPresetCss` uses for presets).
- Spec §7 already allows a theme to "inherit the default theme's" layout for
  a route it doesn't provide. Implement that with a small resolve step
  (Vite plugin or alias fallback) only when theme #2 actually needs it. Not
  before.

### 3.2 A writer-editable appearance file (closes G2)

- New file: `content/settings/appearance.yml`:
  ```yaml
  theme: default
  preset: kagad
  palette: '' # empty = the preset's own
  fonts: '' # empty = the preset's own
  viewTransitions: true
  ```
- `site.config.ts` reads it and merges it under `theme`. **Ownership split:**
  - writer-level appearance → the YAML file (CMS-editable);
  - helper-level settings (`url`, `base`, sections, analytics, raw `tokens`
    overrides) → stay in TS.

  One value, one home. No key is valid in both files; the schema rejects
  duplicates.

- Validated by the same Zod schema (ADR-10). An invalid value fails the
  build, `deploy.yml`'s gate stops the deploy, and the live site keeps its
  last good version. The CMS select fields make an invalid value hard to
  produce in the first place.
- It lives under `content/` because it is the writer's own data and moves
  with the rest of their archive.

### 3.3 Palette and font pairing as independent choices (closes G3)

Split each preset file by token group, **without changing what a preset is**:

```
src/presets/kagad/palette.css   ← --color-* (light + dark)
src/presets/kagad/type.css      ← --font-*, --text-*, --leading-*, --letter-spacing-*
src/presets/kagad/space.css     ← --space-*, --radius, --measure
```

- **A preset** is all three files from the same folder. That's identical to
  today's single file, just split into three.
- **`palette: raat`** swaps in `raat/palette.css`. **`fonts: ol`** swaps in
  `ol/type.css`. The options are the preset ids themselves, so there are no
  new artifacts, no duplicated values, and nothing to keep in sync by hand.
- `src/lib/theme/presets.ts` `loadPresetCss()` concatenates the three chosen
  files. `BaseLayout.astro` still inlines one `<style>`, so the CSS delivery
  in CLAUDE.md is unchanged.
- **Accessibility holds for every combination.** Contrast is a property of
  the palette alone, and `presets.test.ts` already checks every palette in
  light and dark. Fonts don't change contrast; spacing doesn't either.
- **Script safety:** each `type.css` declares which scripts it is tuned for
  (a CSS custom property, e.g. `--type-scripts: latin
devanagari`). If the site `language` is a Devanagari language and the
  chosen font pairing doesn't cover it, the build **warns** and the CMS help
  text says so. Every Latin stack keeps a Devanagari fallback in its chain
  regardless.
- **Web fonts:** a font pairing that references a catalog font (0001 §3.2)
  gets it preloaded automatically by the existing `var(--font-…)` detection.
  Nothing extra to wire.

**Free-form colour pickers or font names are deliberately not exposed in the
CMS.** A writer could produce an inaccessible site or a 300 KB font, and
spec §7/§10 promise they can't. Raw `tokens` overrides remain available to a
helper in `site.config.ts`, where the contrast test still runs (decision D7).

#### 3.3.1 Design rules every palette and font pairing must follow

The writer only ever chooses among options that already meet established
design and accessibility rules. A palette or font pairing doesn't merge
unless it passes. **CI** marks a rule enforced by
`src/presets/presets.test.ts` (extended where noted); **Review** marks a
rule checked by a human in the PR, with the reasoning written in the file's
header comment.

**Palettes**

| Rule                                                                                                                                                                                               | Source                                   | Check                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------- |
| Body text ≥ 4.5:1 against background; large text and UI boundaries ≥ 3:1                                                                                                                           | WCAG 2.1 AA 1.4.3, 1.4.11                | CI (exists)                                  |
| Every palette has a light **and** a dark variant, each meeting the rules on its own                                                                                                                | spec §7                                  | CI (exists)                                  |
| Focus indicator ≥ 3:1 against the colours next to it                                                                                                                                               | WCAG 2.2 2.4.11/2.4.13                   | CI (new)                                     |
| Links are distinguishable without relying on colour alone (underlined by the theme); link vs body text ≥ 3:1 where links aren't underlined                                                         | WCAG 1.4.1                               | CI (new)                                     |
| Text, link and accent pairs stay distinguishable under protanopia, deuteranopia and tritanopia simulation                                                                                          | Colour-blind safe design practice        | CI (new; simulation matrices, no dependency) |
| A small, role-based set: background, surface, text, muted, border, primary, accent, link. No extra decorative colours                                                                              | Theme contract token roles               | CI (token list matches contract)             |
| Built as one harmony: a neutral family plus at most one or two accent hues, related as analogous, complementary or split-complementary. Defined in OKLCH, so lightness steps are perceptually even | Colour theory / perceptual colour spaces | Review                                       |
| No pure `#000` on pure `#fff`. Soft near-black on off-white (and the reverse in dark mode) to reduce glare on long reads                                                                           | Long-form reading practice               | CI (new: flags exact `#000`/`#fff` pairs)    |

**Font pairings**

| Rule                                                                                                                                 | Source                                                | Check                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| At most two families (body + interface), plus one optional display face for headings                                                 | Typographic pairing practice; font budget (0001 §3.8) | CI (new)                                                               |
| Families contrast clearly (e.g. serif body + sans interface) **or** come from one superfamily. Never two similar-but-different faces | Typographic pairing practice                          | Review                                                                 |
| Body face is a text face designed for long reading. Never a display, script or decorative face for body copy                         | Readability                                           | Review                                                                 |
| Body size ≥ 1rem; line height ≥ 1.5 (Latin) and higher for Devanagari (today ≥ 1.8 in `ol`); measure between 45 and 75 characters    | WCAG 1.4.12 text spacing; readability research        | CI (new: range checks on `--text-base`, `--leading-body`, `--measure`) |
| Declares the scripts it is tuned for (`--type-scripts`), and every stack ends in a fallback chain covering the site's script         | spec §7 (Devanagari requirement)                      | CI (new)                                                               |
| Fallback fonts are metric-matched, so swapping in the web font doesn't shift layout                                                  | spec §11 (CLS < 0.05)                                 | CI via the Fonts API's generated fallbacks + Lighthouse                |
| Web fonts are open-licensed (SIL OFL or similar), self-hosted, and within the per-page font budget                                   | spec §11/§14, 0001 §3.2                               | CI (new font-budget and same-origin tests)                             |
| At most two weights per family on a page (e.g. regular + bold), unless the face is variable                                          | Font budget                                           | CI (new)                                                               |

These rules apply equally to the shipped presets and to any palette or
pairing contributed later ("Additional presets contributed by others", spec
§19). Existing presets are re-checked against the new CI rules when they
land. Any preset that fails is fixed before its palette or fonts become
separately selectable.

### 3.4 CMS "Appearance" panel, generated, not hand-written

- `src/lib/cms/model.ts` gains a `select` field type and a single-file entry
  (Pages CMS `type: file`; Sveltia/Decap "file collection").
- The option lists are **generated** from the filesystem: theme directories,
  preset folders. The same goes for labels and one-line descriptions, taken
  from each theme's and preset's header. Adding a theme or preset and running
  `npm run cms:generate` updates both editors. This keeps ADR-9's "no hand
  sync" rule.
- Both editors show help text: "Changes appear on the live site in about two
  minutes."
- **Verify:** select-field and single-file support in the current Pages CMS
  and Sveltia releases. Both document these features, but confirm against
  the pinned versions.

### 3.5 Showing the choices: a preview gallery

The CMS can't render the live site with an unsaved theme, so a writer would
be choosing blind. Fix that statically:

- **Palettes and font pairings:** a build-time, `noindex` page
  (`/appearance/`, excluded from the sitemap and Lighthouse like `/search/`).
  It shows each palette as swatches with sample text, and each font pairing
  setting a short English + Marathi passage. Pure HTML and CSS, 0 KB of JS.
  Each sample sets its own tokens inline, so all of them render on one page.
- **Themes:** structure can't be shown that way. Each theme ships a
  `preview.png` (home + post), referenced in its CMS description and in
  `docs/themes.md`.

### 3.6 CI: every theme must stay healthy

- The build-output suite (ADR-11, layer 2) runs in a **matrix: once per
  theme**, using the demo content and the theme's default preset. SEO tags,
  budgets, links and the 0 KB JS rule are checked for each theme.
- Lighthouse CI: same matrix, representative URLs only.
- `deploy.yml` is unaffected. It builds only the writer's chosen
  combination, as it does today.

### 3.7 Where new themes come from

From proven MIT designs **ported into our theme contract**, per 0001 §3.10,
not invented. A new theme is added only when it is a genuinely different
_structure_ (spec §7). A different colour or font mood is a preset, not a
theme.

## 4. Does this change the website's "soul"?

Checked against `mission.md` and the spec's non-goals:

| Core promise                                                                   | Effect                                                                                                                                                                      |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static files, no server, no database (spec §13, §20)                           | **Unchanged.** Every choice is resolved at build time; the output is still a plain directory                                                                                |
| 0 KB JavaScript, works without JS (spec §10, §11)                              | **Unchanged.** Enforced per theme by the CI matrix                                                                                                                          |
| Ownership and portability (mission)                                            | **Unchanged, slightly better.** Appearance becomes a plain YAML file in the writer's repo, next to their content                                                            |
| The writer never touches code (mission, spec §8)                               | **Improved.** Today changing the look means editing a `.ts` file; after this, it is a dropdown                                                                              |
| A theme can't break SEO, URLs, feeds, search (ADR-6)                           | **Unchanged.** Core still computes all of it; themes still only render props                                                                                                |
| Accessible by default, a writer can't pick an inaccessible site (spec §7, §10) | **Unchanged.** Curated lists only, each palette contrast-tested                                                                                                             |
| Free to run at any traffic (mission)                                           | **Unchanged**                                                                                                                                                               |
| Simplicity is the feature (mission)                                            | **Small cost.** One alias, one YAML file, one select field, a CI matrix. The real ongoing cost is that each extra theme needs its own audit and budgets, so themes stay few |

**Verdict:** the soul is intact. Nothing about how the site is built, served,
owned or read changes. What changes is **who** can make the appearance
choice: it moves from a helper editing TypeScript to a writer using a
dropdown.

## 5. Conflicts with ADRs and the spec

| #       | Rule                                                                                                                        | What rubs                                                                                 | Verdict and resolution                                                                                                                                                                                                                                                                                                                                                                              |
| ------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **K1**  | spec §7, ADR-6 — "MVP ships one theme"; theme #2 only when a real writer needs a different structure                        | A theme picker with one option is pointless; this proposal creates demand for more themes | **Resolved by D5: spec §7 amended (2026-12-05).** §7 now allows several writer-selectable themes, kept few, each a genuinely different structure and ported from open-source designs (0001 §3.10). §19's future list was updated to match. **Still to do:** ADR-6's decision text in `tech-stack.md` ("one theme, six presets, theme #2 as a planned fast-follow") needs a matching amendment note. |
| **K2**  | spec §8 table — theme, preset, colours, fonts are edited in `site.config.ts`                                                | They move to `content/settings/appearance.yml`                                            | **Doc amendment.** Update §8 rows to point at the appearance file / browser editor. Helper-level rows stay on `site.config.ts`.                                                                                                                                                                                                                                                                     |
| **K3**  | mission non-goals — "not a website builder"                                                                                 | Theme/colour/font pickers lean toward builder territory                                   | **Pass, with a guard.** Choices are curated, named bundles. No layout editing, no drag-and-drop, no free colours or fonts in the CMS. Add that guard sentence to spec §20.                                                                                                                                                                                                                          |
| **K4**  | `docs/theme-contract.md` — "a preset is only a token file"                                                                  | Presets become a folder of three token files                                              | **Condition.** Still token-only, still theme-agnostic; only the file layout changes. Update the contract doc. It's a repo-internal change, so it doesn't need a contract major version, but note it in the CHANGELOG.                                                                                                                                                                               |
| **K5**  | ADR-9 spirit and CLAUDE.md — one definition per value, no hand-sync                                                         | Appearance values now span two files; CMS option lists mirror the filesystem              | **Condition.** Each key is valid in exactly one file (schema-enforced); CMS options are generated, never hand-listed.                                                                                                                                                                                                                                                                               |
| **K6**  | CLAUDE.md / ADR-6 — `BaseLayout` is the one component that reads site config, for `theme.preset` / `.tokens` / `.analytics` | It also reads the palette/fonts choice and `viewTransitions`                              | **Condition, doc update.** Same category (site-wide appearance); extend the exception list. Routes still never read theme internals.                                                                                                                                                                                                                                                                |
| **K7**  | ADR-11 — three test layers, each with one job                                                                               | Layer 2 now runs per theme                                                                | **Pass.** Same layer, same job, run N times. CI time grows linearly with theme count, which is one more reason to keep themes few.                                                                                                                                                                                                                                                                  |
| **K8**  | spec §11 budgets; `.lighthouserc.cjs` exclusions                                                                            | New `/appearance/` page; per-theme budgets                                                | **Condition.** `/appearance/` is `noindex`, so it's excluded from the sitemap and Lighthouse for the same reason `/search/` is (CLAUDE.md). Budgets are enforced per theme by the matrix.                                                                                                                                                                                                           |
| **K9**  | spec §10 — a writer can't pick an inaccessible site                                                                         | Mixing palettes, fonts and themes multiplies combinations                                 | **Pass.** Contrast depends only on the palette (tested); themes consume tokens only, so a theme can't introduce an untested colour pair. Theme PRs must pass the shared a11y checks.                                                                                                                                                                                                                |
| **K10** | spec §7 — at least one Devanagari-tuned preset                                                                              | Mixing lets a writer put a Latin font pairing on a Marathi site                           | **Condition.** Build warning plus CMS help text (§3.3); Devanagari fallback in every font stack.                                                                                                                                                                                                                                                                                                    |
| **K11** | Licensing (ADR-12 MIT)                                                                                                      | Ported MIT themes carry their own copyright notice                                        | **Pass, with a duty.** Keep the original MIT notice in the theme folder (`src/themes/<name>/LICENSE`) and credit it in `docs/themes.md`.                                                                                                                                                                                                                                                            |

## 6. Decisions

| #   | Question                                                                       | Decision / recommendation                                                                                                                                            | Status                       |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| D5  | Amend spec §7 to allow more than one theme, added by porting?                  | **Yes.** Spec §7 (and the §19 future list) amended: several writer-selectable themes, few in number, each a different structure, ported from open-source designs     | **Decided**, spec updated    |
| D6  | Expose palette and font pairing as independent choices, or only whole presets? | **Independent choices**, giving the writer more freedom; options come from the curated preset set (§3.3). Presets stay as one-click starting points. Spec §7 updated | **Decided**, spec updated    |
| D7  | Free-form colour/font fields in the CMS?                                       | **No.** Writers choose only from curated palettes and font pairings that pass the design rules in §3.3.1; free-form values stay helper-only in `site.config.ts`      | **Decided**, matches spec §7 |

## 7. Phasing

| Phase                                 | Scope                                                     | Exit criteria                                                                                                                  |
| ------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **A-1 — Resolver**                    | §3.1                                                      | Routes import via `@theme`; an unknown theme name fails the build with the list of valid names; output byte-identical to today |
| **A-2 — Appearance file + CMS panel** | §3.2, §3.4 (theme + preset only)                          | A writer changes the preset in Pages CMS and Sveltia; site redeploys; no `.ts` edit                                            |
| **A-3 — Palette / fonts split**       | §3.3, §3.5 palette and font gallery                       | Every palette passes contrast; gallery renders with 0 KB JS; Devanagari warning works                                          |
| **A-4 — CI matrix**                   | §3.6                                                      | Matrix runs green (with one theme, it's a matrix of one)                                                                       |
| **A-5 — Theme #2**                    | Port an MIT design per 0001 §3.10, with its preview image | Passes the matrix; selectable in the CMS                                                                                       |

A-1 to A-4 can follow 0001's Phase 1 directly. A-3 should land after 0001's
Phase 2, so the font catalog exists when pairings are split.
