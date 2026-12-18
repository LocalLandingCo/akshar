import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colorMix } from '../../lib/a11y/color-mix';
import {
  contrastRatio,
  MIN_CONTRAST_BODY_TEXT,
  MIN_CONTRAST_LARGE_TEXT,
} from '../../lib/a11y/contrast';
import { parseTokensCss } from '../../lib/a11y/parse-tokens';
import { loadPresetCss, listPresetIds } from '../../lib/theme/presets';

// Proposal 0003 §8 / C8: `prabha` derives surfaces (band, tint, the
// secondary fill) from each preset's tokens with color-mix(). A palette
// that passes on its own could still fail once mixed, so every derived
// pair is checked here, for every preset, light and dark — a palette that
// breaks under `prabha` fails CI, not the reader.
//
// The mixes are read from tokens.css itself, not restated, so changing a
// percentage there re-runs this check against the new value.

const tokensCss = readFileSync(
  resolve(process.cwd(), 'src/themes/prabha/styles/tokens.css'),
  'utf-8',
);
const MIX =
  /--_([\w-]+):\s*color-mix\(in (oklab|srgb), var\(--([\w-]+)\) (\d+(?:\.\d+)?)%, var\(--([\w-]+)\)\);/g;

interface Mix {
  name: string;
  space: 'oklab' | 'srgb';
  a: string;
  weight: number;
  b: string;
}

const mixes: Mix[] = [...tokensCss.matchAll(MIX)].map((m) => ({
  name: m[1],
  space: m[2] as Mix['space'],
  a: m[3],
  weight: Number(m[4]) / 100,
  b: m[5],
}));

function derive(tokens: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = { ...tokens, card: tokens['color-surface'] };
  for (const mix of mixes) {
    out[mix.name] = colorMix(mix.space, tokens[mix.a], mix.weight, tokens[mix.b]);
  }
  return out;
}

// [foreground, background, minimum, where it appears]
const PAIRS: Array<[string, string, number, string]> = [
  ['color-text', 'card', MIN_CONTRAST_BODY_TEXT, 'card titles and page cards'],
  ['color-text', 'band', MIN_CONTRAST_BODY_TEXT, 'follow band, blockquotes'],
  ['color-text', 'tint', MIN_CONTRAST_BODY_TEXT, 'section badge'],
  ['color-text', 'secondary', MIN_CONTRAST_BODY_TEXT, 'current nav item'],
  ['color-muted', 'band', MIN_CONTRAST_BODY_TEXT, 'footer text'],
  ['color-muted', 'card', MIN_CONTRAST_BODY_TEXT, 'card excerpt and meta'],
  ['color-accent', 'color-bg', MIN_CONTRAST_LARGE_TEXT, 'wordmark, nav brand (large text)'],
  ['accent-ink', 'card', MIN_CONTRAST_LARGE_TEXT, 'card title on hover (large text)'],
  ['accent-ink', 'tint', MIN_CONTRAST_LARGE_TEXT, 'icon in a tinted circle'],
  ['accent-ink', 'color-bg', MIN_CONTRAST_LARGE_TEXT, 'social and title icons'],
];

describe('prabha tokens.css', () => {
  it('declares the derived surfaces this test checks', () => {
    expect(mixes.map((mix) => mix.name)).toEqual(
      expect.arrayContaining(['band', 'tint', 'secondary', 'accent-ink']),
    );
  });
});

describe.each(listPresetIds())('prabha derived colours on preset "%s"', (id) => {
  const { light, dark } = parseTokensCss(loadPresetCss(id));
  const schemes: Array<[string, Record<string, string>]> = [['light', light]];
  if (Object.keys(dark).length > 0) schemes.push(['dark', { ...light, ...dark }]);

  for (const [scheme, tokens] of schemes) {
    const colors = derive(tokens);
    it.each(PAIRS)(`${scheme}: %s on %s ≥ %s (%s)`, (fg, bg, min) => {
      expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(min);
    });
  }
});
