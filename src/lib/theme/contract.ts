// The theme contract (spec.md §7): the core owns what pages exist, what data
// they get, and what URLs they have. The theme owns what they look like.
// A theme's layouts may consume ONLY these documented props — never read the
// filesystem, never parse content, never construct a URL by hand.
//
// This is a public, versioned promise (ADR-6). Changing a shape here is a
// breaking change for every theme. Adding an optional field is not: a theme
// that doesn't know about it just ignores it (proposal 0003 §7).

/** Contract version. Minor bumps are additive; see docs/theme-contract.md. */
export const THEME_CONTRACT_VERSION = '1.1.0';

export interface NavItem {
  label: string;
  href: string;
  /** True when this item represents the current page (for aria-current). */
  current?: boolean;
}

export interface LinkItem {
  label: string;
  url: string;
}

export interface SiteMeta {
  /** The home page's href (base-path aware). Use this, never a literal "/". */
  homeHref: string;
  /** Set when the archive is enabled. */
  archiveHref?: string;
  /** Set when search is enabled. A GET form with `name="q"` here works with no JS. */
  searchHref?: string;
  title: string;
  tagline?: string;
  description: string;
  language: string;
  dir: 'ltr' | 'rtl';
  author: {
    name: string;
    bio?: string;
    /** Already base-path-resolved; use as an `src` as-is. */
    avatar?: string;
    links: LinkItem[];
  };
  nav: NavItem[];
  features: {
    search: boolean;
    archive: boolean;
    rss: boolean;
    readingTime: boolean;
    share: boolean;
  };
  rssHref?: string;
}

export interface TagRef {
  name: string;
  href: string;
}

export interface SectionRef {
  id: string;
  label: string;
  href: string;
}

export interface CoverImage {
  /**
   * Either an Astro-processed image reference (`astro:assets` — the
   * content schema's `image()` result) or a plain site-root-absolute
   * string path (what the hosted CMS's media uploads actually produce —
   * see content.config.ts). Typed `unknown` here to keep this contract
   * file free of Astro-internal asset types; a theme narrows it at the one
   * place it actually renders the cover, the same pattern used for
   * `Content` below. Only the processed form carries known dimensions.
   */
  src: unknown;
  alt: string;
  width?: number;
  height?: number;
}

/** What a post looks like in a list (home, section index, tag index, archive). */
export interface PostSummary {
  href: string;
  title: string;
  date: Date;
  excerpt: string;
  section: SectionRef;
  tags: TagRef[];
  cover?: CoverImage;
  readingTimeMinutes?: number;
}

export type ShareNetwork = 'whatsapp' | 'facebook' | 'x' | 'email';

/** A plain outbound share link, fully built by the core (src/lib/seo/share.ts). */
export interface ShareLink {
  network: ShareNetwork;
  /** The network's name, for an accessible label ("WhatsApp", "Email"). */
  label: string;
  href: string;
}

/** What a single post page gets, in addition to everything in PostSummary. */
export interface PostFull extends PostSummary {
  /** The rendered body — an Astro component to render with `<Content />`. */
  Content: unknown;
  description: string;
  canonicalUrl: string;
  /** Up to 2 newer-first posts from the same section, never this post. (1.1) */
  related?: PostSummary[];
  /** Up to 2 newest posts from any section, excluding this post and `related`. (1.1) */
  latest?: PostSummary[];
  /** Outbound share links; absent when `features.share` is off. (1.1) */
  share?: ShareLink[];
}

export interface PageFull {
  href: string;
  title: string;
  description?: string;
  canonicalUrl: string;
  Content: unknown;
}

// -- UI strings -------------------------------------------------------------
// Every piece of interface text, as a table. Never hardcoded in a layout —
// that is what makes a non-English site possible without a fork (ADR-6).
//
// A theme's `strings.ts` must export `stringsFor(language)`, returning the
// table for a BCP-47 language tag (falling back to its own default). Routes
// call it with site.config.ts's `language`, so a theme that ships several
// tables gets the right one with no writer configuration.

export type StringsFor = (language: string) => UIStrings;

export interface UIStrings {
  common: {
    noPostsYet: string;
  };
  nav: {
    homeLabel: string;
    archiveLabel: string;
    searchLabel: string;
    skipToContent: string;
  };
  post: {
    publishedOn: (date: string) => string;
    readingTime: (minutes: number) => string;
    tagsLabel: string;
  };
  section: {
    description: (label: string) => string;
  };
  archive: {
    title: string;
  };
  tag: {
    title: (tag: string) => string;
  };
  search: {
    title: string;
    inputLabel: string;
    placeholder: string;
    noJsMessage: string;
    noResults: string;
    prompt: string;
    /** Heading for the always-visible tag/archive browse section below the search box. */
    browseHeading: string;
  };
  notFound: {
    title: string;
    message: string;
    backHome: string;
  };
  footer: {
    rssLabel: string;
    builtWith: string;
  };
}
