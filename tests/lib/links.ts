import { distFileExists } from './dist';

/** Every `href="..."` value in an HTML string, in document order (attribute-value only, no dedup). */
export function extractHrefs(html: string): string[] {
  const hrefs: string[] = [];
  const pattern = /href="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html))) {
    hrefs.push(match[1]);
  }
  return hrefs;
}

/** Site-relative, on-origin hrefs only — not mailto:, not external http(s), not bare fragments. */
export function isInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

/** Resolves a site-relative href (as generated with trailingSlash: "always") to the dist/ file it should be. */
export function resolvesInDist(href: string): boolean {
  const raw = href.split('#')[0].split('?')[0];
  if (raw === '') return true; // "/#fragment"-only case, already handled by split
  // A Markdown link to a non-Latin slug ("/poems/पाऊस/") is percent-encoded
  // by the renderer, exactly as a browser would request it; the dist folder
  // holds the decoded name. Decode before looking it up (malformed → as-is).
  let withoutFragment = raw;
  try {
    withoutFragment = decodeURIComponent(raw);
  } catch {
    /* keep raw */
  }
  const path = withoutFragment.endsWith('/') ? `${withoutFragment}index.html` : withoutFragment;
  return distFileExists(path);
}
