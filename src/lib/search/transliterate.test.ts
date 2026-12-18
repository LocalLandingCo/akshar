import { describe, expect, it } from 'vitest';
import { devanagariToLatin, hasDevanagari, looseLatin } from './transliterate';

describe('devanagariToLatin', () => {
  it('gives a casual phonetic form a reader would type', () => {
    expect(devanagariToLatin('भेट')).toBe('bheta');
    expect(devanagariToLatin('पाऊस')).toBe('paaoosa');
  });

  it('handles conjuncts (virama) and anusvara', () => {
    expect(devanagariToLatin('संध्याकाळ')).toBe('sandhyaakaala');
  });

  it('converts Devanagari digits', () => {
    expect(devanagariToLatin('२०२६')).toBe('2026');
  });

  it('passes Latin text and punctuation through unchanged', () => {
    expect(devanagariToLatin('Hello, जग!')).toBe('Hello, jaga!');
  });

  it('treats decomposed input the same as precomposed', () => {
    expect(devanagariToLatin('क़'.normalize('NFD'))).toBe(devanagariToLatin('क़'.normalize('NFC')));
  });
});

describe('looseLatin', () => {
  it('folds doubled vowels so casual spellings meet', () => {
    expect(looseLatin('sandhyaakaala')).toContain(looseLatin('Sandhyakal'));
    expect(looseLatin('Paaoosa')).toBe('pausa');
  });
});

describe('hasDevanagari', () => {
  it('detects the script', () => {
    expect(hasDevanagari('a पाऊस')).toBe(true);
    expect(hasDevanagari('rain')).toBe(false);
  });
});
