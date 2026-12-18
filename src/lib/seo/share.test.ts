import { describe, expect, it } from 'vitest';
import { shareLinks } from './share';

const URL_ = 'https://example.com/poems/पाऊस/';

describe('shareLinks', () => {
  const links = shareLinks('पाऊस & ऊन', URL_);
  const byNetwork = Object.fromEntries(links.map((link) => [link.network, link.href]));

  it('returns WhatsApp, Facebook, X and email, in that order', () => {
    expect(links.map((link) => link.network)).toEqual(['whatsapp', 'facebook', 'x', 'email']);
  });

  it('percent-encodes the title and the URL, so "&" and Devanagari survive', () => {
    expect(byNetwork.facebook).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(URL_)}`,
    );
    expect(byNetwork.x).toContain(`text=${encodeURIComponent('पाऊस & ऊन')}`);
    expect(byNetwork.x).not.toContain(' & ');
    expect(decodeURIComponent(byNetwork.whatsapp.split('text=')[1])).toBe(`पाऊस & ऊन ${URL_}`);
  });

  it('builds a mailto with no recipient', () => {
    expect(byNetwork.email.startsWith('mailto:?subject=')).toBe(true);
  });

  it('carries no tracking parameters', () => {
    for (const link of links) expect(link.href).not.toMatch(/utm_|fbclid|ref=/);
  });

  it('can be limited to a subset', () => {
    expect(shareLinks('t', URL_, ['email']).map((link) => link.network)).toEqual(['email']);
  });
});
