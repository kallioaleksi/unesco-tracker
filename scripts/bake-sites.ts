/**
 * Offline data generator: fetches every UNESCO World Heritage Site from
 * Wikidata and writes `src/data/sites.generated.json`, which the app bundles
 * for an instant, offline-capable first load.
 *
 * Run in any environment with outbound network access:
 *
 *   bun run bake
 *
 * The app works without this (it fetches from Wikidata at runtime and caches),
 * but baking makes the first paint instant and removes the runtime dependency.
 */
import { join } from 'node:path';
import type { SiteIndex } from '../src/types.ts';
import { fetchSiteIndex } from '../src/data/wikidata.ts';

const outPath = join(import.meta.dir, '..', 'src', 'data', 'sites.generated.json');

console.log('Querying Wikidata for all World Heritage Sites…');
const index: SiteIndex = await fetchSiteIndex();
index.source = 'baked';

await Bun.write(outPath, `${JSON.stringify(index)}\n`);

console.log(`Wrote ${index.sites.length} sites -> ${outPath}`);
