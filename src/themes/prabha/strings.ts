import type { StringsFor, UIStrings } from '../../lib/theme/contract';
import { formatNumber } from './lib';

// `prabha`'s interface text, in English and Marathi (proposal 0003 §7.3).
// Two tables per language:
//
// - `UIStrings`: the contract table every theme provides. The core reads
//   it too (navigation labels), so its shape is fixed by contract.ts.
// - `PrabhaStrings`: words only this theme's layouts use ("Share this",
//   "More from …"). Layouts pick it with `prabhaStrings(site.language)`.
//
// One language per site (decision P4). A writer who wants [REF]'s bilingual
// headings ("माझ्याबद्दल (About Me)") edits the `mr` table below; nothing
// else changes.

export interface PrabhaStrings {
  backTo: (label: string) => string;
  moreFrom: (label: string) => string;
  latest: string;
  latestHeading: string;
  viewAll: string;
  browseByTag: string;
  viewArchive: string;
  about: string;
  contact: string;
  follow: string;
  followHeading: string;
  followIntro: string;
  shareThis: string;
  shareVia: (network: string) => string;
  postCount: (count: number) => string;
  goToTop: string;
  menu: string;
  featured: string;
  previous: string;
  next: string;
  slideLabel: (index: number, total: number) => string;
}

function english(): { ui: UIStrings; theme: PrabhaStrings } {
  return {
    ui: {
      common: { noPostsYet: 'Nothing published yet.' },
      nav: {
        homeLabel: 'Home',
        archiveLabel: 'Archive',
        searchLabel: 'Search',
        skipToContent: 'Skip to content',
      },
      post: {
        publishedOn: (date) => `Published ${date}`,
        readingTime: (minutes) => `${minutes} min read`,
        tagsLabel: 'Tags',
      },
      section: { description: (label) => `Writing in ${label}` },
      archive: { title: 'Archive' },
      tag: { title: (tag) => `Posts tagged “${tag}”` },
      search: {
        title: 'Search',
        inputLabel: 'Search posts',
        placeholder: 'Search…',
        noJsMessage: 'Search needs JavaScript enabled. Browse by tag or the archive instead.',
        noResults: 'No results. Try a different word, or browse by tag or the archive.',
        prompt: 'Type to search titles, excerpts, and tags.',
        browseHeading: 'Browse by tag',
      },
      notFound: {
        title: 'Page not found',
        message: "The page you're looking for doesn't exist or may have moved.",
        backHome: 'Back to home',
      },
      footer: { rssLabel: 'RSS feed', builtWith: 'Built with Akshar' },
    },
    theme: {
      backTo: (label) => `Back to ${label}`,
      moreFrom: (label) => `More from ${label}`,
      latest: 'Latest',
      latestHeading: 'Latest writing',
      viewAll: 'View all writing',
      browseByTag: 'Browse by tag',
      viewArchive: 'View the full archive by year',
      about: 'About',
      contact: 'Contact me',
      follow: 'Follow',
      followHeading: 'Follow along',
      followIntro: 'New writing, wherever you like to read.',
      shareThis: 'Share this',
      shareVia: (network) => `Share via ${network}`,
      postCount: (count) => (count === 1 ? '1 post' : `${count} posts`),
      goToTop: 'Go to top',
      menu: 'Menu',
      featured: 'Featured',
      previous: 'Previous',
      next: 'Next',
      slideLabel: (index, total) => `${index} of ${total}`,
    },
  };
}

function marathi(): { ui: UIStrings; theme: PrabhaStrings } {
  const n = (value: number) => formatNumber('mr', value);
  return {
    ui: {
      common: { noPostsYet: 'अजून काहीही प्रकाशित झालेले नाही.' },
      nav: {
        homeLabel: 'मुखपृष्ठ',
        archiveLabel: 'संग्रह',
        searchLabel: 'शोध',
        skipToContent: 'मजकुराकडे जा',
      },
      post: {
        publishedOn: (date) => `प्रकाशित ${date}`,
        readingTime: (minutes) => `${n(minutes)} मिनिटे वाचन`,
        tagsLabel: 'टॅग',
      },
      section: { description: (label) => `${label} मधील लेखन` },
      archive: { title: 'संग्रह' },
      tag: { title: (tag) => `“${tag}” टॅग असलेले लेखन` },
      search: {
        title: 'शोध',
        inputLabel: 'लेखन शोधा',
        placeholder: 'शोधा…',
        noJsMessage: 'शोधासाठी JavaScript सुरू असणे आवश्यक आहे. त्याऐवजी टॅग किंवा संग्रह पाहा.',
        noResults: 'काहीही सापडले नाही. दुसरा शब्द वापरून पाहा, किंवा टॅग किंवा संग्रह पाहा.',
        prompt: 'शीर्षक, सारांश आणि टॅगमध्ये शोधण्यासाठी टाइप करा.',
        browseHeading: 'टॅगनुसार वाचा',
      },
      notFound: {
        title: 'पान सापडले नाही',
        message: 'तुम्ही शोधत असलेले पान अस्तित्वात नाही, किंवा ते हलवले गेले असेल.',
        backHome: 'मुखपृष्ठावर परत',
      },
      footer: { rssLabel: 'RSS फीड', builtWith: 'अक्षर वापरून बनवलेले' },
    },
    theme: {
      backTo: (label) => `${label} कडे परत`,
      moreFrom: (label) => `${label} मधील आणखी`,
      latest: 'नवीन',
      latestHeading: 'नवीन लेखन',
      viewAll: 'सर्व लेखन पाहा',
      browseByTag: 'टॅगनुसार वाचा',
      viewArchive: 'वर्षानुसार संपूर्ण संग्रह पाहा',
      about: 'माझ्याबद्दल',
      contact: 'संपर्क करा',
      follow: 'फॉलो करा',
      followHeading: 'सोबत राहा',
      followIntro: 'नवीन लेखन, तुम्हाला आवडेल तिथे.',
      shareThis: 'शेअर करा',
      shareVia: (network) => `${network} वर शेअर करा`,
      postCount: (count) => `${n(count)} लेखन`,
      goToTop: 'वर जा',
      menu: 'मेनू',
      featured: 'निवडक',
      previous: 'मागील',
      next: 'पुढील',
      slideLabel: (index, total) => `${n(total)} पैकी ${n(index)}`,
    },
  };
}

const TABLES: Record<string, () => { ui: UIStrings; theme: PrabhaStrings }> = {
  en: english,
  mr: marathi,
};

function tablesFor(language: string) {
  const primary = language.toLowerCase().split('-')[0];
  return (TABLES[primary] ?? english)();
}

/** The contract table for a BCP-47 language tag; English when there is no table for it. */
export const stringsFor: StringsFor = (language) => tablesFor(language).ui;

/** `prabha`'s own extra strings, for the same language. */
export function prabhaStrings(language: string): PrabhaStrings {
  return tablesFor(language).theme;
}

const strings: UIStrings = english().ui;
export default strings;
