/** Category of a World Heritage Site as classified by UNESCO. */
export type SiteCategory = 'cultural' | 'natural' | 'mixed';

/**
 * A single UNESCO World Heritage Site.
 *
 * `id` is the numeric part of the site's Wikidata QID (e.g. `Q9259` -> 9259).
 * Using the stable numeric id keeps share links compact and independent of the
 * dataset's ordering.
 */
export interface Site {
  /** Numeric Wikidata id (QID without the leading "Q"). */
  id: number;
  /** English label / common name. */
  name: string;
  /** Country / countries (comma separated when transnational). */
  country: string;
  /** UNESCO region, when known (e.g. "Europe and North America"). */
  region?: string;
  /** Year the site was inscribed on the World Heritage List. */
  year?: number;
  /** UNESCO category. */
  category: SiteCategory;
  /** Whether the site is on the List of World Heritage in Danger. */
  danger?: boolean;
  /** Latitude in decimal degrees. */
  lat?: number;
  /** Longitude in decimal degrees. */
  lon?: number;
  /** Title of the English Wikipedia article, used to fetch descriptions. */
  wikipediaTitle?: string;
}

/** The full site index plus provenance metadata. */
export interface SiteIndex {
  sites: Site[];
  /** ISO timestamp of when the index was fetched/generated. */
  fetchedAt: string;
  /** Where the data came from. */
  source: 'wikidata' | 'baked' | 'seed';
}

/** A named checklist. A user may keep several (e.g. "Visited", "Wishlist"). */
export interface TrackerList {
  id: string;
  name: string;
  /** Numeric site ids marked complete in this list. */
  completed: number[];
  createdAt: string;
  updatedAt: string;
}

/** A lazily-loaded Wikipedia summary for one site. */
export interface SiteSummary {
  extract: string;
  thumbnail?: string;
  pageUrl?: string;
}

export type SortKey = 'name' | 'country' | 'year' | 'category' | 'done';
export type SortDir = 'asc' | 'desc';

export interface SortState {
  key: SortKey;
  dir: SortDir;
}

export interface Filters {
  query: string;
  category: SiteCategory | 'all';
  status: 'all' | 'done' | 'todo';
}
