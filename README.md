# 🌍 UNESCO World Heritage Tracker

A fast, offline-capable single-page app for tracking which of the ~1,200 UNESCO
World Heritage Sites you've visited. No accounts, no backend — everything lives
in your browser's local storage, and progress can be shared with a link.

Built with **React + TypeScript**, bundled with **Bun's native bundler** (no
Vite/webpack), linted/formatted with **Biome**. Pure static output, designed to
be dropped into **Bunny.net Storage + CDN**. No SSR.

## Features

- **Full site list (~1,200)** pulled live from **Wikidata** and cached locally.
- **Search** by name or country (diacritic-insensitive) and **sort** by name,
  country, year, type, or visited status.
- **Descriptions in accordions**, lazy-loaded from the **Wikipedia** REST API
  (with thumbnail, coordinates, and links) and cached per site.
- **Mark sites visited** — stored in `localStorage`.
- **Multiple lists** per user (e.g. _Visited_, _Wishlist_, _Europe 2026_).
- **Shareable links** — a compact, URL-safe encoding of a list's state that the
  recipient can import as their own list. Nothing is uploaded anywhere.
- **Works offline / instantly** when you bake the dataset (see below); otherwise
  it fetches on first load and falls back to a small built-in sample.
- Light/dark theme, keyboard-accessible, responsive.

## Getting started

Requires [Bun](https://bun.sh) ≥ 1.1.

```bash
bun install
bun run dev        # start the dev server (http://localhost:3000)
```

Other scripts:

```bash
bun test           # run the unit tests (share codec, storage, search, parser)
bun run typecheck  # tsc --noEmit
bun run lint       # biome check .
bun run build      # produce a static site in dist/
bun run bake       # fetch all sites from Wikidata into src/data/sites.generated.json
```

## Data sources

| What            | Source                                   | When            |
| --------------- | ---------------------------------------- | --------------- |
| Site list       | Wikidata SPARQL (`query.wikidata.org`)   | first load / bake |
| Descriptions    | Wikipedia REST summary API               | on accordion open |
| Your progress   | `localStorage` (never leaves the device) | always          |

The app resolves its site list from the best available source, in order:

1. **Baked JSON** (`src/data/sites.generated.json`) — bundled, instant, offline.
2. **localStorage cache** — a previous successful Wikidata fetch (refreshed after 30 days).
3. **Live Wikidata fetch** — ~1,200 sites, cached on success.
4. **Seed** — a small curated sample so the UI is never empty.

### Baking the dataset (recommended for production)

Running `bun run bake` queries Wikidata once and writes the full list to
`src/data/sites.generated.json`. The next `bun run build` bundles it, so the
deployed site loads the whole list instantly with no runtime dependency on
Wikidata. Re-run it whenever you want to refresh the data.

> If you skip baking, the app still works: it fetches from Wikidata in the
> browser on first visit and caches the result.

## Deploying to Bunny.net

This is a fully static site — the whole `dist/` directory is uploadable as-is.

```bash
bun run bake     # optional but recommended: bundle the full dataset
bun run build    # outputs dist/
```

Then:

1. Create a **Storage Zone** in Bunny.net and upload the **contents** of `dist/`
   (so `index.html` is at the zone root).
2. Create a **Pull Zone** connected to that Storage Zone.
3. Set the origin/index file to `index.html`. A `404.html` copy is emitted for
   SPA-style fallback, though the app uses hash-based state so deep links resolve
   from `index.html` regardless.

Because the site is static and cache-friendly, everything is served from the CDN
edge. Descriptions and (unless baked) the site list are fetched by the visitor's
browser directly from Wikipedia/Wikidata.

## How sharing works

A share link encodes the list name plus the set of visited site ids
(numeric Wikidata QIDs) as sorted delta-varints, base64url-encoded, in the URL
hash (`#s=…`). It's compact — a couple hundred visited sites fit comfortably in a
normal URL — and dataset-order-independent. Opening such a link offers to import
the list; it's never sent to a server. See `src/lib/share.ts`.

## Project layout

```
index.html              # entry (bundled by Bun)
scripts/build.ts        # production build via Bun.build
scripts/bake-sites.ts   # offline Wikidata -> sites.generated.json
src/
  data/                 # Wikidata + Wikipedia fetchers, seed, generated JSON
  lib/                  # pure logic: search/sort, storage, share codec, index loader
  hooks/                # useSites, useLists
  components/           # table, rows/accordions, list manager, share, stats, modal
  App.tsx  main.tsx  index.css  types.ts
```

The pure logic in `src/lib` and the Wikidata parser are covered by `bun test`
(`*.test.ts`).

## Tech notes

- **No SSR**, no server code, no runtime framework beyond React.
- Bun's bundler handles TSX, CSS and JSON imports directly — no Vite config.
- Data classification (cultural / natural / mixed) is derived from the site's
  UNESCO selection criteria (i–vi cultural, vii–x natural).
