import { describe, expect, it } from 'vitest';
import { colorMix } from './color-mix';

describe('colorMix', () => {
  it('returns the endpoints at 100% and 0%', () => {
    expect(colorMix('oklab', '#6650d6', 1, '#ffffff')).toBe('#6650d6');
    expect(colorMix('oklab', '#6650d6', 0, '#ffffff')).toBe('#ffffff');
  });

  it('mixes in sRGB channel by channel', () => {
    expect(colorMix('srgb', '#000000', 0.5, '#ffffff')).toBe('#808080');
  });

  it('mixes black and white in OKLab to a perceptual mid grey, lighter than sRGB', () => {
    // Chrome: color-mix(in oklab, black 50%, white) → rgb(99, 99, 99)
    expect(colorMix('oklab', '#000000', 0.5, '#ffffff')).toBe('#636363');
  });
});
