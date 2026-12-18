import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../theme/contract';
import { relatedPosts } from './related';

function post(href: string, section: string, day: number): PostSummary {
  return {
    href,
    title: href,
    date: new Date(Date.UTC(2026, 0, day)),
    excerpt: '',
    section: { id: section, label: section, href: `/${section}/` },
    tags: [],
  };
}

// Newest first, as the route passes them.
const all = [
  post('/poems/e/', 'poems', 5),
  post('/essays/d/', 'essays', 4),
  post('/poems/c/', 'poems', 3),
  post('/essays/b/', 'essays', 2),
  post('/poems/a/', 'poems', 1),
];

describe('relatedPosts', () => {
  it('returns same-section posts, newest first, never the current post', () => {
    const { related } = relatedPosts(all[2], all);
    expect(related.map((p) => p.href)).toEqual(['/poems/e/', '/poems/a/']);
  });

  it('fills "latest" from any section, skipping the current post and anything in related', () => {
    const { latest } = relatedPosts(all[2], all);
    expect(latest.map((p) => p.href)).toEqual(['/essays/d/', '/essays/b/']);
  });

  it('respects the limit', () => {
    const { related, latest } = relatedPosts(all[0], all, 1);
    expect(related).toHaveLength(1);
    expect(latest).toHaveLength(1);
  });

  it('returns empty lists for a site with one post', () => {
    expect(relatedPosts(all[0], [all[0]])).toEqual({ related: [], latest: [] });
  });
});
