import { parseHexColor, type RGB } from './contrast';

// CSS `color-mix()` for two opaque colours, in `srgb` or `oklab`: the same
// math a browser does, so a test can check the contrast of colours a theme
// derives at runtime (proposal 0003 §8) instead of only the preset's own
// literals. No dependency; just the published OKLab matrices.

type Vec3 = [number, number, number];

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => {
  const c = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, c)) * 255);
};

function rgbToOklab({ r, g, b }: RGB): Vec3 {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToRgb([L, a, b]: Vec3): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

function toHex({ r, g, b }: RGB): string {
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** `color-mix(in <space>, a <weight * 100>%, b)` for two opaque hex colours. */
export function colorMix(space: 'srgb' | 'oklab', a: string, weight: number, b: string): string {
  const ca = parseHexColor(a);
  const cb = parseHexColor(b);
  if (space === 'srgb') {
    const mix = (x: number, y: number) => Math.round(x * weight + y * (1 - weight));
    return toHex({ r: mix(ca.r, cb.r), g: mix(ca.g, cb.g), b: mix(ca.b, cb.b) });
  }
  const la = rgbToOklab(ca);
  const lb = rgbToOklab(cb);
  const mixed = la.map((v, i) => v * weight + lb[i] * (1 - weight)) as Vec3;
  return toHex(oklabToRgb(mixed));
}
