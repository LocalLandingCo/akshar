# Vendored icons (proposal 0003, decision P2)

Plain SVG files, inlined at build time by `components/Icon.astro`. No
icon package is installed.

- `lucide/` — interface icons from [Lucide](https://lucide.dev) v0.453.0,
  ISC (`lucide/LICENSE`).
- `simple-icons/` — brand icons from [Simple Icons](https://simpleicons.org),
  CC0 (`simple-icons/LICENSE`).

To add one: copy the SVG from the upstream set into the right folder (keep
`viewBox`, use `currentColor` for stroke or fill, drop width/height), and add
its name to `IconName` in `../lib.ts`. Brand icons are referenced as
`brand-<file name>`. Icons that repeat on every card are applied as CSS masks
instead (`styles/components.css`), so they don't grow each page.
