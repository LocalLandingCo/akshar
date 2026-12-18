import type { PostSummary } from '../theme/contract';
import { devanagariToLatin, hasDevanagari, looseLatin } from './transliterate';

// Build-time JSON index (spec.md §17): title, excerpt, tags, section, date,
// slug — never full bodies, which is what keeps the index a few KB and the
// zero-JS reading budget intact (it's fetched only on /search).

export interface SearchEntry {
  title: string;
  excerpt: string;
  tags: string[];
  section: string;
  sectionLabel: string;
  date: string;
  href: string;
  /**
   * A loose Latin transliteration of the title and tags, present only when
   * they contain Devanagari, so "bhet" finds भेट (proposal 0003 §7.4).
   * Computed here at build time; the reader's browser only compares.
   */
  latin?: string;
}

export function toSearchEntry(post: PostSummary): SearchEntry {
  const tags = post.tags.map((tag) => tag.name);
  const source = [post.title, ...tags].join(' ');
  return {
    title: post.title,
    excerpt: post.excerpt,
    tags,
    section: post.section.id,
    sectionLabel: post.section.label,
    date: post.date.toISOString(),
    href: post.href,
    ...(hasDevanagari(source) ? { latin: looseLatin(devanagariToLatin(source)) } : {}),
  };
}
