// Small, pure presentation helpers for `prabha`. Theme-local on purpose:
// none of these decide data or URLs (that's the core's job), they only
// decide how already-resolved data is drawn.

/** Icon files under ./icons/, by short name. */
export type IconName =
  | 'search'
  | 'menu'
  | 'x'
  | 'arrow-left'
  | 'arrow-right'
  | 'arrow-up'
  | 'calendar'
  | 'clock'
  | 'tag'
  | 'mail'
  | 'rss'
  | 'share-2'
  | 'search-x'
  | 'link'
  | 'brand-instagram'
  | 'brand-youtube'
  | 'brand-facebook'
  | 'brand-x'
  | 'brand-whatsapp';

export interface NetworkInfo {
  icon: IconName;
  /** True for a social network (shown in the follow band), false for mail or a plain link. */
  social: boolean;
}

const HOSTS: Array<[RegExp, IconName]> = [
  [/(^|\.)instagram\.com$/, 'brand-instagram'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'brand-youtube'],
  [/(^|\.)(facebook\.com|fb\.com)$/, 'brand-facebook'],
  [/(^|\.)(x\.com|twitter\.com)$/, 'brand-x'],
  [/(^|\.)(wa\.me|whatsapp\.com)$/, 'brand-whatsapp'],
];

/** Maps one of `author.links` to an icon by its URL. Unknown hosts get a plain link icon. */
export function networkFor(url: string): NetworkInfo {
  if (url.startsWith('mailto:')) return { icon: 'mail', social: false };
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return { icon: 'link', social: false };
  }
  for (const [pattern, icon] of HOSTS) {
    if (pattern.test(host)) return { icon, social: true };
  }
  return { icon: 'link', social: false };
}

/**
 * The first user-perceived character of a title, for the typographic cover
 * placeholder. A grapheme cluster, not a code point: "कोकण" starts with
 * "को" and "क्षण" with "क्ष", never a bare "क".
 */
export function firstGrapheme(text: string, language = 'und'): string {
  const trimmed = text.trim();
  const segments = new Intl.Segmenter(language, { granularity: 'grapheme' }).segment(trimmed);
  const first = segments[Symbol.iterator]().next();
  return first.done ? '' : first.value.segment;
}

/**
 * True when every letter is Latin. Uppercase and letter-spacing are applied
 * only then: on Devanagari, uppercase does nothing and tracking breaks the
 * shirorekha (the joining headline), whatever the page's `lang` says.
 */
export function isLatinText(text: string): boolean {
  return /^[\p{Script=Latin}\p{N}\p{P}\p{S}\p{Zs}]*$/u.test(text) && /\p{L}/u.test(text);
}

/** A localised integer ("१२" for mr, "12" for en). */
export function formatNumber(language: string, value: number): string {
  return new Intl.NumberFormat(language, { useGrouping: false }).format(value);
}

export function formatDate(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(date);
}

/** A string safe to put inside a CSS string literal in a `style` attribute. */
export function cssString(text: string): string {
  const escaped = text.replace(/["\\]/g, (ch) => `\\${ch}`).replace(/\n/g, ' ');
  return `"${escaped}"`;
}
