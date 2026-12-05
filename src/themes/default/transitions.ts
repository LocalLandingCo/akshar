// A CSS view-transition-name must be a plain identifier — this turns a
// post's href (which contains "/" and, for non-Latin slugs, arbitrary
// script) into one safe value. PostCard.astro (the listing thumbnail) and
// Post.astro (the hero image) both call this on the same post's href, so
// Astro's View Transitions matches the two elements and morphs between
// them instead of cross-fading two unrelated images.
export function coverTransitionName(href: string): string {
  return `cover-${href.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')}`;
}
