import { load } from 'cheerio';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { beforeAll, describe, expect, it } from 'vitest';
import siteConfig from '../site.config';
import {
  distExists,
  distFileExists,
  fileSize,
  gzipSize,
  listHtmlFiles,
  readDist,
} from './lib/dist';
import { extractHrefs, isInternalHref, resolvesInDist } from './lib/links';

// ADR-11 layer 2: assertions on the actual generated artifact, which is
// what a reader receives. Requires `dist/` to already exist — run
// `npm run build` first (that's what `npm run test:build-output` does).

const KB = 1024;
const NOINDEX_PATHS = new Set(['/search/', '/404.html']);

function pageScriptBytes(html: string): number {
  let total = 0;
  const modulePattern = /<script type="module"[^>]*>([\s\S]*?)<\/script>/g;
  let match: RegExpExecArray | null;
  while ((match = modulePattern.exec(html))) {
    total += Buffer.byteLength(match[1], 'utf-8');
  }
  const srcPattern = /<script[^>]*\ssrc="([^"]+)"[^>]*>/g;
  while ((match = srcPattern.exec(html))) {
    if (distFileExists(match[1])) total += fileSize(match[1]);
  }
  return total;
}

function urlPathFor(htmlFile: string): string {
  return htmlFile === '/404.html' ? '/404.html' : htmlFile.replace(/index\.html$/, '');
}

beforeAll(() => {
  if (!distExists()) {
    throw new Error(
      'dist/ does not exist — run `npm run build` before `npm run test:build-output`.',
    );
  }
});

describe('drafts never reach production', () => {
  it('excludes the draft post entirely — no file, no path, no reference', () => {
    for (const file of listHtmlFiles()) {
      const html = readDist(file);
      expect(html).not.toContain('a-draft-in-progress');
      expect(html).not.toContain('A Draft in Progress');
    }
    expect(distFileExists('essays/a-draft-in-progress/index.html')).toBe(false);
  });
});

describe('SEO tags present in served HTML (spec.md §9)', () => {
  const htmlFiles = listHtmlFiles();

  it.each(htmlFiles)('%s has a title, meta description, and OG tags', (file) => {
    const html = readDist(file);
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain('<meta property="og:title"');
    expect(html).toContain('<meta property="og:description"');
  });

  it.each(htmlFiles.filter((f) => !NOINDEX_PATHS.has(urlPathFor(f))))(
    '%s (indexable) has a canonical URL and an OG image',
    (file) => {
      const html = readDist(file);
      expect(html).toContain('<link rel="canonical"');
      expect(html).toContain('<meta property="og:image"');
    },
  );

  it.each([...NOINDEX_PATHS])('%s is marked noindex', (path) => {
    const file = path === '/404.html' ? '/404.html' : `${path}index.html`;
    const html = readDist(file);
    expect(html).toContain('<meta name="robots" content="noindex">');
  });
});

describe('weight budgets (spec.md §11, compressed)', () => {
  it('every page ships 0 KB of JS, except /search/, which stays under 20 KB', () => {
    // Strict regardless of theme.viewTransitions: page transitions are a CSS
    // rule now (proposal 0001 §3.1), so they cost no JS. If this fails after
    // a theme change, something reintroduced a script on reading pages.
    for (const file of listHtmlFiles()) {
      const bytes = pageScriptBytes(readDist(file));
      if (urlPathFor(file) === '/search/') {
        // Uncompressed byte count — a conservative (larger) bound than the
        // gzip-compressed budget every other row in spec.md §11 is stated in.
        expect(bytes).toBeLessThan(20 * KB);
      } else {
        expect(bytes, `${file} should ship 0 KB of JS`).toBe(0);
      }
    }
  });

  it('the view-transition rule is on every page exactly when theme.viewTransitions is set', () => {
    for (const file of listHtmlFiles()) {
      const html = readDist(file);
      if (siteConfig.theme.viewTransitions) {
        expect(html, `${file} should opt in to view transitions`).toContain('@view-transition');
      } else {
        expect(html, `${file} should not opt in to view transitions`).not.toContain(
          '@view-transition',
        );
      }
    }
  });

  it('the theme CSS (shared file + inlined preset) stays under 20 KB compressed', () => {
    // base.css is structural and never varies per build, so it's a real
    // external, cacheable stylesheet under dist/_astro/. The active preset
    // is a build-time choice from site.config.ts, which can't participate
    // in Astro's static per-page CSS-link analysis (that needs a literal,
    // unconditional import) — it's inlined as a <style> tag instead
    // (BaseLayout.astro). Both count against the one CSS budget.
    const html = readDist('/index.html');
    const linkMatch = html.match(/href="(\/_astro\/[^"]+\.css)"/);
    expect(linkMatch, 'expected a bundled theme stylesheet link on the home page').toBeTruthy();
    const externalCss = readDist(linkMatch![1]);

    const inlineMatch = html.match(/<style>([\s\S]*?)<\/style>/);
    expect(inlineMatch, 'expected the preset to be inlined as a <style> tag').toBeTruthy();
    const inlineCss = inlineMatch![1];

    expect(gzipSize(externalCss) + gzipSize(inlineCss)).toBeLessThan(20 * KB);
  });

  it('every page stays under 30 KB of HTML, compressed', () => {
    for (const file of listHtmlFiles()) {
      expect(gzipSize(readDist(file)), file).toBeLessThan(30 * KB);
    }
  });
});

describe('sitemap.xml and rss.xml (spec.md §9)', () => {
  const sitemapIndex = readDist('/sitemap-index.xml');
  const sitemap = readDist('/sitemap-0.xml');
  const rss = readDist('/rss.xml');

  it('are well-formed XML', () => {
    expect(XMLValidator.validate(sitemapIndex)).toBe(true);
    expect(XMLValidator.validate(sitemap)).toBe(true);
    expect(XMLValidator.validate(rss)).toBe(true);
  });

  it('sitemap excludes the draft and the search page', () => {
    expect(sitemap).not.toContain('a-draft-in-progress');
    expect(sitemap).not.toContain('/search/');
  });

  it('sitemap includes the home page and every published post', () => {
    expect(sitemap).toContain('<loc>https://example.akshar.dev/</loc>');
    expect(sitemap).toContain('/essays/on-owning-your-words/');
    expect(sitemap).toContain('/poems/a-quiet-hour/');
  });

  it('rss.xml contains every published post and not the draft', () => {
    const parser = new XMLParser();
    const parsed = parser.parse(rss);
    const items = parsed.rss.channel.item;
    const titles = (Array.isArray(items) ? items : [items]).map(
      (item: { title: string }) => item.title,
    );
    expect(titles).toContain('On Owning Your Words');
    expect(titles).toContain('A Quiet Hour');
    expect(titles).not.toContain('A Draft in Progress');
  });
});

describe('no internal link 404s', () => {
  const htmlFiles = listHtmlFiles();

  it.each(htmlFiles)('%s has no broken internal link', (file) => {
    const html = readDist(file);
    const broken = extractHrefs(html)
      .filter(isInternalHref)
      .filter((href) => !resolvesInDist(href));
    expect(broken, `broken links on ${file}`).toEqual([]);
  });
});

describe('no third-party requests (spec.md §14, §16)', () => {
  // Links to other sites (share, social, a post's own outbound links) are
  // fine: nothing is fetched until a reader clicks. Anything the browser
  // loads by itself — images, scripts, stylesheets, fonts, iframes — must be
  // same-origin. The one sanctioned exception is the writer's opt-in
  // analytics script.
  const analyticsSrc = siteConfig.analytics?.src;

  it.each(listHtmlFiles())('%s loads nothing from another origin', (file) => {
    const $ = load(readDist(file));
    const external: string[] = [];
    $('[src], link[href], [srcset]').each((_, el) => {
      const node = $(el);
      if (
        node.is('link') &&
        !/stylesheet|preload|modulepreload|icon/.test(node.attr('rel') ?? '')
      ) {
        return;
      }
      for (const value of [node.attr('src'), node.attr('href'), node.attr('srcset')]) {
        if (value && /^(https?:)?\/\//.test(value.trim()) && value !== analyticsSrc) {
          external.push(value);
        }
      }
    });
    expect(external).toEqual([]);
  });
});

// Proposal 0003 §8: gates specific to the `prabha` theme's markup. They
// run only when it's the built theme (CI builds every theme in turn).
describe.runIf(siteConfig.theme.name === 'prabha')('prabha theme (proposal 0003 §8)', () => {
  const htmlFiles = listHtmlFiles();
  const postFiles = htmlFiles.filter(
    (file) => /^\/[^/]+\/[^/]+\/index\.html$/.test(file) && !file.startsWith('/tags/'),
  );

  it('found the post pages to check', () => {
    expect(postFiles.length).toBeGreaterThan(3);
  });

  it.each(htmlFiles)('%s: every post card has exactly one link to its post', (file) => {
    const $ = load(readDist(file));
    $('article.post-card').each((_, card) => {
      const links = $(card).find('a').not('.pills a');
      expect(links.length, `a card on ${file}`).toBe(1);
    });
  });

  it.each(htmlFiles)('%s: inline icon markup stays under 6 KB', (file) => {
    // Icons are inlined SVG; each one counts toward the page's HTML. Past
    // this budget, switch to a per-page <symbol> sprite (0003 §8). Icons
    // that repeat per card are CSS masks, so this doesn't grow with posts.
    const html = readDist(file);
    const svgBytes = (html.match(/<svg[\s\S]*?<\/svg>/g) ?? []).reduce(
      (total, svg) => total + Buffer.byteLength(svg, 'utf-8'),
      0,
    );
    expect(svgBytes).toBeLessThan(6 * KB);
  });

  it.each(htmlFiles)('%s: uppercase and tracking only ever land on Latin labels', (file) => {
    const $ = load(readDist(file));
    $('.badge--latin').each((_, el) => {
      expect($(el).text()).not.toMatch(/[ऀ-ॿ]/);
    });
  });

  it('the home page LCP image (first spotlight slide) loads eagerly at high priority', () => {
    const $ = load(readDist('/index.html'));
    const slides = $('.spotlight__slide img');
    if (slides.length === 0) return; // fewer than two covers: no spotlight
    expect(slides.first().attr('loading')).toBe('eager');
    expect(slides.first().attr('fetchpriority')).toBe('high');
    slides.slice(1).each((_, img) => expect($(img).attr('loading')).toBe('lazy'));
  });

  it('view-transition names are unique on every page (a duplicate cancels the transition)', () => {
    for (const file of htmlFiles) {
      const names = [...readDist(file).matchAll(/view-transition-name: ?([^;"]+)/g)].map(
        (m) => m[1],
      );
      expect(new Set(names).size, file).toBe(names.length);
    }
  });

  it.each(postFiles)('%s: share links match features.share', (file) => {
    const $ = load(readDist(file));
    const hrefs = $('.share-card a')
      .map((_, a) => $(a).attr('href'))
      .get();
    if (siteConfig.features.share) {
      expect(hrefs.some((href) => href.startsWith('https://wa.me/?text='))).toBe(true);
      expect(hrefs.some((href) => href.startsWith('mailto:?subject='))).toBe(true);
      for (const href of hrefs) expect(href).not.toMatch(/utm_|fbclid/);
    } else {
      expect(hrefs).toEqual([]);
    }
  });

  it('the search form works without JavaScript: a GET to the search page with q', () => {
    const $ = load(readDist('/index.html'));
    const form = $('form[role="search"]').first();
    expect(form.attr('method')).toBe('get');
    expect(form.attr('action')).toBe('/search/');
    expect(form.find('input[name="q"]').length).toBe(1);
  });
});
