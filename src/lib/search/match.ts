import type { SearchEntry } from './index';
import { looseLatin } from './transliterate';

// Client-side matching (spec.md §17, ADR-8): simple field-weighted
// substring matching, no stemming or fuzzy logic — proportionate to a
// corpus of a few hundred documents. NFC normalization before comparison
// is the one genuinely load-bearing rule: the same visible character can
// arrive precomposed or as base + combining mark depending on whether it
// came from a CMS, a phone keyboard, or a paste, and an unnormalized
// comparison silently fails for a visually identical query.

export interface SearchResult {
  entry: SearchEntry;
  score: number;
}

// `latin` (a build-time transliteration of a Devanagari title and tags)
// ranks lowest: it only exists to let a Latin-keyboard query find a
// Devanagari post at all, never to outrank a direct match.
const WEIGHTS = { title: 3, tags: 2, excerpt: 1, latin: 0.5 };

function normalize(text: string): string {
  return text.normalize('NFC').toLowerCase();
}

export function searchEntries(entries: SearchEntry[], rawQuery: string): SearchResult[] {
  const query = normalize(rawQuery).trim();
  if (!query) return [];

  const looseQuery = looseLatin(query);
  const results: SearchResult[] = [];
  for (const entry of entries) {
    let score = 0;
    if (normalize(entry.title).includes(query)) score += WEIGHTS.title;
    if (entry.tags.some((tag) => normalize(tag).includes(query))) score += WEIGHTS.tags;
    if (normalize(entry.excerpt).includes(query)) score += WEIGHTS.excerpt;
    // 3+ letters: a one- or two-letter Latin query would match nearly every
    // transliterated entry, which is noise rather than a result.
    if (score === 0 && looseQuery.length >= 3 && entry.latin?.includes(looseQuery)) {
      score += WEIGHTS.latin;
    }
    if (score > 0) results.push({ entry, score });
  }

  return results.sort((a, b) => b.score - a.score || b.entry.date.localeCompare(a.entry.date));
}
