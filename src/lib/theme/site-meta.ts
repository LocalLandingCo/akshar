import type { CollectionEntry } from 'astro:content';
import siteConfig from '../../../site.config';
import { getNavigation } from '../navigation';
import { archiveHref, homeHref, rssHref as buildRssHref, searchHref, withBase } from '../urls';
import type { SiteMeta, UIStrings } from './contract';

/** Assembles the SiteMeta every layout receives, from site.config.ts + the theme's strings. */
export function buildSiteMeta(
  pages: CollectionEntry<'pages'>[],
  strings: UIStrings,
  currentPath?: string,
): SiteMeta {
  const { avatar } = siteConfig.author;
  return {
    homeHref: homeHref(),
    archiveHref: siteConfig.features.archive ? archiveHref() : undefined,
    searchHref: siteConfig.features.search ? searchHref() : undefined,
    title: siteConfig.title,
    tagline: siteConfig.tagline,
    description: siteConfig.description,
    language: siteConfig.language,
    dir: siteConfig.dir,
    author: {
      ...siteConfig.author,
      // A writer types a site-root path ("/images/me.jpg") or a full URL;
      // only the former needs the base path in front of it.
      avatar: avatar && avatar.startsWith('/') ? withBase(avatar) : avatar,
    },
    nav: getNavigation(pages, strings, currentPath),
    features: {
      search: siteConfig.features.search,
      archive: siteConfig.features.archive,
      rss: siteConfig.features.rss,
      readingTime: siteConfig.features.readingTime,
      share: siteConfig.features.share,
    },
    rssHref: siteConfig.features.rss ? buildRssHref() : undefined,
  };
}
