/**
 * Pure filtering and sorting of the site list. No React, no I/O — unit-tested
 * in `search.test.ts`.
 */
import type { Filters, Site, SortState } from '../types.ts';

/** Case/diacritic-insensitive normalization for search matching. */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesQuery(site: Site, needle: string): boolean {
  if (!needle) return true;
  return normalize(`${site.name} ${site.country}`).includes(needle);
}

/** Filter sites by query text, category and completion status. */
export function filterSites(sites: Site[], filters: Filters, completed: ReadonlySet<number>): Site[] {
  const needle = normalize(filters.query);
  return sites.filter((site) => {
    if (!matchesQuery(site, needle)) return false;
    if (filters.category !== 'all' && site.category !== filters.category) return false;
    if (filters.status === 'done' && !completed.has(site.id)) return false;
    if (filters.status === 'todo' && completed.has(site.id)) return false;
    return true;
  });
}

const CATEGORY_ORDER: Record<Site['category'], number> = {
  cultural: 0,
  natural: 1,
  mixed: 2,
};

function compare(a: Site, b: Site, sort: SortState, completed: ReadonlySet<number>): number {
  switch (sort.key) {
    case 'name':
      return a.name.localeCompare(b.name);
    case 'country':
      return a.country.localeCompare(b.country) || a.name.localeCompare(b.name);
    case 'year':
      // Sites without a year sort last regardless of direction.
      return (a.year ?? Number.POSITIVE_INFINITY) - (b.year ?? Number.POSITIVE_INFINITY);
    case 'category':
      return CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.name.localeCompare(b.name);
    case 'done': {
      const da = completed.has(a.id) ? 1 : 0;
      const db = completed.has(b.id) ? 1 : 0;
      return da - db || a.name.localeCompare(b.name);
    }
  }
}

/** Return a new, sorted array (stable, does not mutate input). */
export function sortSites(sites: Site[], sort: SortState, completed: ReadonlySet<number>): Site[] {
  const copy = [...sites];
  copy.sort((a, b) => {
    const result = compare(a, b, sort, completed);
    return sort.dir === 'asc' ? result : -result;
  });
  return copy;
}

/** Filter then sort in one call. */
export function filterAndSort(
  sites: Site[],
  filters: Filters,
  sort: SortState,
  completed: ReadonlySet<number>,
): Site[] {
  return sortSites(filterSites(sites, filters, completed), sort, completed);
}
