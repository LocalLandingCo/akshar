// A CSS view-transition-name must be a plain identifier. Turns a post's
// href (which contains "/" and, for non-Latin slugs, any script) into one.
// PostCard and the Post hero call this on the same href, so the browser
// morphs the card's cover into the hero on navigation.
export function coverTransitionName(href: string): string {
  return `cover-${href.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')}`;
}
