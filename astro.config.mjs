// @ts-check
import sitemap from '@astrojs/sitemap';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'astro/config';
import siteConfig from './site.config.ts';

// The site URL and base path have exactly one definition — site.config.ts —
// and everything else (canonical URLs, OG tags, sitemap, feed, nav hrefs,
// the CMS config) derives from it. tech-stack.md ADR-9 names the opposite
// as the single largest source of coupling in the reference project.
export default defineConfig({
  site: siteConfig.url,
  base: siteConfig.base || undefined,
  trailingSlash: 'always',
  build: {
    // Presets are picked at build time from site.config.ts, which means
    // they can't participate in Astro's static per-page CSS-link analysis
    // (that needs a literal, unconditional import) — they're injected as
    // inline text instead (BaseLayout.astro). base.css never varies, so
    // keep IT a genuine external, cacheable stylesheet rather than letting
    // Astro's size-based auto-inline heuristic fold it into every page too.
    inlineStylesheets: 'never',
  },
  vite: {
    resolve: {
      // Routes import their layouts and strings from `@theme/…`, never from
      // a named theme folder, so switching `theme.name` in site.config.ts
      // swaps the whole presentation layer with no route edits (proposal
      // 0002 §3.1, 0003 Phase 0). tsconfig.json's matching `paths` entry
      // points type-checking at the default theme; every theme implements
      // the same layout props (src/lib/theme/contract.ts), so that's sound.
      alias: {
        '@theme': fileURLToPath(new URL(`./src/themes/${siteConfig.theme.name}`, import.meta.url)),
      },
    },
  },
  integrations: [
    // Drafts are excluded for free — they never have a route in a
    // production build (see isVisible/getStaticPaths). Search is a utility
    // page, not content, so it's filtered out here and noindex'd in its head.
    sitemap({
      filter: (page) => !page.includes('/search/'),
    }),
  ],
});
