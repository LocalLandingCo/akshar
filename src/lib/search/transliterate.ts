// A lossy, casual Devanagari → Latin transliteration used only to widen
// search matching, never for display (proposal 0003 §7.4). Ported from
// प्राजक्तप्रभा's `client/src/lib/transliterate.ts` (MIT).
//
// A post published through the CMS is usually Devanagari end to end:
// title, slug, tags and body. A reader who types "bhet" on a phone with an
// English keyboard should still find भेट. This derives a Latin form once,
// at build time, into the search index, so the reader's browser does no
// extra work beyond one more substring comparison.
//
// Intentionally phonetic rather than strict IAST: both ट and त become "t",
// because a reader typing a query doesn't know diacritics, and a collision
// only ever adds a match, never loses one. Not a general transliterator:
// nukta forms and rare marks are approximated or dropped.

const INDEPENDENT_VOWELS: Record<string, string> = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ऊ: 'oo',
  ऋ: 'ri',
  ॠ: 'ri',
  ऌ: 'lu',
  ॡ: 'lu',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
  // Marathi candra vowels, used for English loanwords (बॅंक, ऑफिस)
  ॲ: 'a',
  ऑ: 'o',
};

const NUKTA_CONSONANTS: Record<string, string> = {
  क़: 'q',
  ख़: 'kh',
  ग़: 'g',
  ज़: 'z',
  ड़: 'r',
  ढ़: 'rh',
  फ़: 'f',
  य़: 'y',
};

const CONSONANTS: Record<string, string> = {
  क: 'k',
  ख: 'kh',
  ग: 'g',
  घ: 'gh',
  ङ: 'ng',
  च: 'ch',
  छ: 'chh',
  ज: 'j',
  झ: 'jh',
  ञ: 'ny',
  ट: 't',
  ठ: 'th',
  ड: 'd',
  ढ: 'dh',
  ण: 'n',
  त: 't',
  थ: 'th',
  द: 'd',
  ध: 'dh',
  न: 'n',
  प: 'p',
  फ: 'ph',
  ब: 'b',
  भ: 'bh',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  श: 'sh',
  ष: 'sh',
  स: 's',
  ह: 'h',
  ळ: 'l', // Marathi retroflex L
};

const MATRAS: Record<string, string> = {
  'ा': 'aa',
  'ि': 'i',
  'ी': 'ee',
  'ु': 'u',
  'ू': 'oo',
  'ृ': 'ri',
  'ॄ': 'ri',
  'े': 'e',
  'ै': 'ai',
  'ो': 'o',
  'ौ': 'au',
  // candra matras (बॅट, डॉक्टर)
  'ॅ': 'a',
  'ॉ': 'o',
};

const VIRAMA = '्';
const NUKTA = '़';
const ANUSVARA = 'ं';
const VISARGA = 'ः';
const CHANDRABINDU = 'ँ';
const AVAGRAHA = 'ऽ';

const DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

export function devanagariToLatin(text: string): string {
  const chars = Array.from(text.normalize('NFC'));
  let out = '';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];

    if (DIGITS[ch]) {
      out += DIGITS[ch];
      continue;
    }
    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
      continue;
    }
    if (ch === ANUSVARA || ch === CHANDRABINDU) {
      out += 'n';
      continue;
    }
    if (ch === VISARGA) {
      out += 'h';
      continue;
    }
    if (ch === AVAGRAHA || ch === VIRAMA || ch === NUKTA) continue;

    const consonant = NUKTA_CONSONANTS[ch] ?? CONSONANTS[ch];
    if (consonant === undefined) {
      out += ch; // not Devanagari: Latin, punctuation and spaces pass through
      continue;
    }

    // A base consonant followed by a combining nukta is close enough
    // without its own table: just consume the mark.
    let next = chars[i + 1];
    if (next === NUKTA) {
      i += 1;
      next = chars[i + 1];
    }

    if (next === VIRAMA) {
      out += consonant; // conjunct: no inherent vowel
      i += 1;
    } else if (next !== undefined && MATRAS[next]) {
      out += consonant + MATRAS[next];
      i += 1;
    } else {
      out += consonant + 'a'; // inherent vowel
    }
  }

  return out;
}

/**
 * Folds the spellings a casual typist mixes up ("aa"/"a", "ee"/"i",
 * "oo"/"u") so "sandhyakal" matches "sandhyaakaala". Applied to both the
 * index's Latin form and the reader's query, never to display text.
 */
export function looseLatin(text: string): string {
  return text.toLowerCase().replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u');
}

/** True when the text contains any Devanagari letter. */
export function hasDevanagari(text: string): boolean {
  return /[ऀ-ॿ]/.test(text);
}
