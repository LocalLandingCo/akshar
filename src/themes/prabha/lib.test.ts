import { describe, expect, it } from 'vitest';
import { cssString, firstGrapheme, formatNumber, isLatinText, networkFor } from './lib';

describe('networkFor', () => {
  it('maps known social hosts to brand icons', () => {
    expect(networkFor('https://www.instagram.com/someone')).toEqual({
      icon: 'brand-instagram',
      social: true,
    });
    expect(networkFor('https://youtu.be/abc').icon).toBe('brand-youtube');
    expect(networkFor('https://twitter.com/someone').icon).toBe('brand-x');
    expect(networkFor('https://wa.me/123').icon).toBe('brand-whatsapp');
  });

  it('treats mailto and unknown hosts as non-social', () => {
    expect(networkFor('mailto:a@example.com')).toEqual({ icon: 'mail', social: false });
    expect(networkFor('https://example.com')).toEqual({ icon: 'link', social: false });
    expect(networkFor('not a url')).toEqual({ icon: 'link', social: false });
  });

  it('does not match a host that merely ends in the same letters', () => {
    expect(networkFor('https://notx.com').social).toBe(false);
  });
});

describe('firstGrapheme', () => {
  it('keeps a consonant with its vowel sign', () => {
    expect(firstGrapheme('कोकणातली सकाळ', 'mr')).toBe('को');
  });

  it('keeps a conjunct whole', () => {
    expect(firstGrapheme('क्षण', 'mr')).toBe('क्ष');
  });

  it('works for Latin and ignores leading space', () => {
    expect(firstGrapheme('  On owning', 'en')).toBe('O');
    expect(firstGrapheme('')).toBe('');
  });
});

describe('isLatinText', () => {
  it('is true only for Latin letters', () => {
    expect(isLatinText('Essays')).toBe(true);
    expect(isLatinText('Poems & Notes 2')).toBe(true);
    expect(isLatinText('कविता')).toBe(false);
    expect(isLatinText('Poems कविता')).toBe(false);
    expect(isLatinText('2026')).toBe(false);
  });
});

describe('formatNumber', () => {
  it('uses Devanagari digits for Marathi', () => {
    expect(formatNumber('mr', 12)).toBe('१२');
    expect(formatNumber('en', 2026)).toBe('2026');
  });
});

describe('cssString', () => {
  it('quotes and escapes', () => {
    expect(cssString('Say "hi"')).toBe('"Say \\"hi\\""');
  });
});
