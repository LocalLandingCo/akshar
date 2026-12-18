import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Themes live one folder each under src/themes/. Resolved from
// process.cwd() for the same reason as presets.ts: this module is reached
// from the Vite pipeline, Astro's relocated prerender chunks, and plain
// `tsx` scripts, and the project root is the only path stable across all
// three.
const THEMES_DIR = resolve(process.cwd(), 'src/themes');

/** The shipped default (proposal 0003, P1). `saral` is the minimal, text-first alternative. */
export const DEFAULT_THEME = 'prabha';

export function listThemeIds(): string[] {
  return readdirSync(THEMES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}
