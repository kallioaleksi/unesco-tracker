/**
 * Fetches the full list of UNESCO World Heritage Sites from Wikidata.
 *
 * Wikidata's SPARQL endpoint (`query.wikidata.org`) is CORS-enabled, so this
 * runs entirely in the browser — no server, no API key. The same query powers
 * the offline `bun run bake` script (see `scripts/bake-sites.ts`).
 *
 * The parser (`parseWikidataBindings`) is pure and unit-tested; the network
 * fetch is a thin wrapper around it.
 */
import type { Site, SiteCategory, SiteIndex } from '../types.ts';

export const WIKIDATA_ENDPOINT = 'https://query.wikidata.org/sparql';

/**
 * All items whose "heritage designation" (P1435) is "World Heritage Site"
 * (Q9259). We pull country (P17), coordinates (P625), the inscription date
 * (P580 qualifier on the designation statement), the selection criteria
 * (P2614, used to classify cultural/natural/mixed) and the English Wikipedia
 * article. Rows are not aggregated — a transnational site or one with several
 * criteria yields multiple rows that we merge by id in `parseWikidataBindings`.
 */
export const SITES_SPARQL = `SELECT ?site ?siteLabel ?countryLabel ?coord ?start ?critLabel ?article WHERE {
  ?site wdt:P1435 wd:Q9259 .
  OPTIONAL { ?site wdt:P17 ?country . }
  OPTIONAL { ?site wdt:P625 ?coord . }
  OPTIONAL {
    ?site p:P1435 ?desig .
    ?desig ps:P1435 wd:Q9259 .
    OPTIONAL { ?desig pq:P580 ?start . }
  }
  OPTIONAL {
    ?site wdt:P2614 ?crit .
    ?crit rdfs:label ?critLabel .
    FILTER(LANG(?critLabel) = "en")
  }
  OPTIONAL {
    ?article schema:about ?site ;
             schema:isPartOf <https://en.wikipedia.org/> .
  }
  SERVICE wikibase:label { bd:serviceLabel bd:serviceParam wikibase:language "en" . }
}`;

interface SparqlValue {
  type: string;
  value: string;
  'xml:lang'?: string;
}
type SparqlBinding = Record<string, SparqlValue | undefined>;
interface SparqlResponse {
  results?: { bindings?: SparqlBinding[] };
}

const ROMAN: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
};

/** Pull the QID number out of an entity URI like `.../entity/Q9259`. */
function qidNumber(uri: string): number | null {
  const match = /Q(\d+)$/.exec(uri);
  return match?.[1] ? Number.parseInt(match[1], 10) : null;
}

/** Parse a WKT `Point(lon lat)` literal into `[lat, lon]`. */
export function parsePoint(wkt: string): { lat: number; lon: number } | undefined {
  const match = /Point\(([-\d.]+)\s+([-\d.]+)\)/.exec(wkt);
  if (!match?.[1] || !match[2]) return undefined;
  return { lon: Number.parseFloat(match[1]), lat: Number.parseFloat(match[2]) };
}

/** Extract the roman-numeral ordinal from a criterion label, e.g. "... (iii)". */
function criterionOrdinal(label: string): number | undefined {
  const match = /\(([ivx]+)\)/i.exec(label);
  const roman = match?.[1]?.toLowerCase();
  return roman ? ROMAN[roman] : undefined;
}

/** Cultural = criteria i–vi, natural = vii–x, both = mixed. */
export function categoryFromCriteria(ordinals: Iterable<number>): SiteCategory {
  let cultural = false;
  let natural = false;
  for (const n of ordinals) {
    if (n >= 1 && n <= 6) cultural = true;
    else if (n >= 7 && n <= 10) natural = true;
  }
  if (cultural && natural) return 'mixed';
  if (natural) return 'natural';
  return 'cultural';
}

interface Accum {
  name: string;
  countries: Set<string>;
  criteria: Set<number>;
  year?: number;
  lat?: number;
  lon?: number;
  wikipediaTitle?: string;
}

/** Convert raw SPARQL bindings into a de-duplicated, sorted list of sites. */
export function parseWikidataBindings(json: SparqlResponse): Site[] {
  const bindings = json.results?.bindings ?? [];
  const byId = new Map<number, Accum>();

  for (const b of bindings) {
    const siteUri = b.site?.value;
    if (!siteUri) continue;
    const id = qidNumber(siteUri);
    if (id === null) continue;

    let acc = byId.get(id);
    if (!acc) {
      acc = { name: b.siteLabel?.value ?? `Q${id}`, countries: new Set(), criteria: new Set() };
      byId.set(id, acc);
    }

    const country = b.countryLabel?.value;
    // The label service falls back to the bare QID when no label exists; skip those.
    if (country && !/^Q\d+$/.test(country)) acc.countries.add(country);

    const crit = b.critLabel?.value;
    if (crit) {
      const ord = criterionOrdinal(crit);
      if (ord) acc.criteria.add(ord);
    }

    if (acc.year === undefined && b.start?.value) {
      const year = Number.parseInt(b.start.value.slice(0, 4), 10);
      if (Number.isFinite(year)) acc.year = year;
    }

    if (acc.lat === undefined && b.coord?.value) {
      const point = parsePoint(b.coord.value);
      if (point) {
        acc.lat = point.lat;
        acc.lon = point.lon;
      }
    }

    if (!acc.wikipediaTitle && b.article?.value) {
      acc.wikipediaTitle = decodeURIComponent(b.article.value.split('/wiki/')[1] ?? '').replace(
        /_/g,
        ' ',
      );
    }
  }

  const sites: Site[] = [];
  for (const [id, acc] of byId) {
    const site: Site = {
      id,
      name: acc.name,
      country: [...acc.countries].sort().join(', '),
      category: categoryFromCriteria(acc.criteria),
    };
    if (acc.year !== undefined) site.year = acc.year;
    if (acc.lat !== undefined) site.lat = acc.lat;
    if (acc.lon !== undefined) site.lon = acc.lon;
    if (acc.wikipediaTitle) site.wikipediaTitle = acc.wikipediaTitle;
    sites.push(site);
  }

  sites.sort((a, b) => a.name.localeCompare(b.name));
  return sites;
}

/** Build the GET URL for the SPARQL query (JSON results). */
export function sparqlUrl(query: string, endpoint = WIKIDATA_ENDPOINT): string {
  return `${endpoint}?format=json&query=${encodeURIComponent(query)}`;
}

/** Fetch and parse the full site index from Wikidata. */
export async function fetchSiteIndex(signal?: AbortSignal): Promise<SiteIndex> {
  const res = await fetch(sparqlUrl(SITES_SPARQL), {
    headers: { Accept: 'application/sparql-results+json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Wikidata query failed: HTTP ${res.status}`);
  }
  const json = (await res.json()) as SparqlResponse;
  const sites = parseWikidataBindings(json);
  if (sites.length === 0) {
    throw new Error('Wikidata returned no sites');
  }
  return { sites, fetchedAt: new Date().toISOString(), source: 'wikidata' };
}
