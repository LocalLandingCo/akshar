# Themes

A theme decides what the site's pages look like: their layout, components
and motion. It never decides what pages exist, what's on them, or their
URLs; that's the core's job ([theme-contract.md](./theme-contract.md)).
Colour and type come from the **preset** (palette and fonts), which works
with any theme.

Choose one in `site.config.ts`:

```ts
theme: {
  name: 'prabha', // or 'saral'
  preset: 'kagad',
},
```

## `prabha` (प्रभा, "radiance"): the default

A card-based publication layout, adapted from the design of प्राजक्तप्रभा
([proposal 0003](./proposals/0003-prabha-theme.md)).

- **Home:** a large wordmark masthead with the writer's social icons and
  tagline, then a cover **spotlight** (a swipeable carousel of the newest
  posts with covers), a **tag cloud**, the latest posts as a two-column
  **card grid**, an **author card** (photo, bio, "Contact me") and a
  **follow band** with one card per social profile.
- **Post:** back link, section badge, display title, date, reading time
  and tags, the cover as a hero image, the text, a **share** block, then
  "More from this section" and "Latest".
- **Listings** (section, tag, archive, search): one skeleton (back link,
  title, count, card grid). The archive groups cards by year.
- A slim navigation bar sticks to the top; on phones it folds into a menu.
  A "back to top" button appears after you scroll.

Things worth knowing:

- **Every section appears only when it has something to show.** No social
  links means no follow band; fewer than two posts with covers means no
  spotlight; no bio or photo means no author card. There are no extra
  settings to switch them on.
- **A post without a cover is fine.** Its card shows the first letter of
  its title, large, on a tint of your accent colour, so the grid stays
  even. In Devanagari that's a whole syllable, कोकण → को, not a bare क.
- **The author photo** comes from `author.avatar` in `site.config.ts`
  (a path under `public/`, e.g. `/images/me.jpg`).
- **Social icons** are picked from each `author.links` URL: Instagram,
  YouTube, Facebook, X/Twitter and WhatsApp get their logo; a `mailto:`
  link becomes the "Contact me" button; anything else gets a plain link
  icon.
- **Share links** can be turned off with `features.share: false`.
- **Interface text** is in English, or in Marathi when `language` is `mr`
  (with Devanagari numerals: "५ लेखन"). To add a language, add a table to
  `src/themes/prabha/strings.ts`.
- **No JavaScript** on any page except search, like every Akshar theme.
  The carousel, menu, back-to-top button and share links are all HTML and
  CSS. The carousel's arrows and dots appear in browsers that support CSS
  scroll markers (Chromium today); everywhere else it still swipes and
  scrolls.

## `saral` (सरळ, "plain")

The minimal, text-first layout: one column, a generous measure, a lead
story, and typography doing the work. Cover images show when a post has
one, and nothing is lost without one. Choose it when you want the page
to be only the words.

`saral` ships English interface text only.

## Credits

`prabha` adapts the design of **प्राजक्तप्रभा** (MIT) and follows the component
recipes of **shadcn/ui** (MIT); no code was copied from either. Its icons
are vendored from **Lucide** (ISC) and **Simple Icons** (CC0). Notices are
in `src/themes/prabha/LICENSE` and next to the icon files.
