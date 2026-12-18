import type { PostSummary } from '../theme/contract';

// "More from this section" and "Latest" for the bottom of a post page
// (proposal 0003 §7.1). Deliberately not similarity scoring: spec.md §8
// keeps computed "related posts" FUTURE and allows exactly this,
// same-section lists. Pure over already-resolved summaries, so the route
// does the collection work and this stays unit-testable.

export interface RelatedPosts {
  related: PostSummary[];
  latest: PostSummary[];
}

/**
 * @param current The post being shown.
 * @param all Every visible post, sorted newest-first.
 * @param limit How many of each to return.
 */
export function relatedPosts(current: PostSummary, all: PostSummary[], limit = 2): RelatedPosts {
  const others = all.filter((post) => post.href !== current.href);
  const related = others.filter((post) => post.section.id === current.section.id).slice(0, limit);
  const taken = new Set(related.map((post) => post.href));
  const latest = others.filter((post) => !taken.has(post.href)).slice(0, limit);
  return { related, latest };
}
