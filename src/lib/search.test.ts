import { describe, expect, test } from 'bun:test';
import type { Filters, Site, SortState } from '../types.ts';
import { filterAndSort, filterSites, normalize, sortSites } from './search.ts';

const SITES: Site[] = [
  { id: 1, name: 'Taj Mahal', country: 'India', year: 1983, category: 'cultural' },
  { id: 2, name: 'Great Barrier Reef', country: 'Australia', year: 1981, category: 'natural' },
  { id: 3, name: 'Machu Picchu', country: 'Peru', year: 1983, category: 'mixed' },
  { id: 4, name: 'Åland something', country: 'Finland', category: 'cultural' },
];

const baseFilters: Filters = { query: '', category: 'all', status: 'all' };

describe('normalize', () => {
  test('lowercases and strips diacritics', () => {
    expect(normalize('  Åland Café ')).toBe('aland cafe');
  });
});

describe('filterSites', () => {
  test('matches name or country, diacritic-insensitive', () => {
    expect(filterSites(SITES, { ...baseFilters, query: 'peru' }, new Set()).map((s) => s.id)).toEqual([3]);
    expect(filterSites(SITES, { ...baseFilters, query: 'aland' }, new Set()).map((s) => s.id)).toEqual([4]);
  });

  test('filters by category', () => {
    expect(
      filterSites(SITES, { ...baseFilters, category: 'natural' }, new Set()).map((s) => s.id),
    ).toEqual([2]);
  });

  test('filters by completion status', () => {
    const done = new Set([1, 2]);
    expect(filterSites(SITES, { ...baseFilters, status: 'done' }, done).map((s) => s.id)).toEqual([1, 2]);
    expect(filterSites(SITES, { ...baseFilters, status: 'todo' }, done).map((s) => s.id)).toEqual([3, 4]);
  });
});

describe('sortSites', () => {
  const asc = (key: SortState['key']): SortState => ({ key, dir: 'asc' });

  test('sorts by name', () => {
    expect(sortSites(SITES, asc('name'), new Set()).map((s) => s.name)[0]).toBe('Åland something');
  });

  test('sorts by year with missing years last', () => {
    const ids = sortSites(SITES, asc('year'), new Set()).map((s) => s.id);
    expect(ids[ids.length - 1]).toBe(4); // no year -> last
  });

  test('does not mutate the input array', () => {
    const copy = [...SITES];
    sortSites(SITES, asc('country'), new Set());
    expect(SITES).toEqual(copy);
  });

  test('descending reverses order', () => {
    const ascNames = sortSites(SITES, asc('name'), new Set()).map((s) => s.name);
    const descNames = sortSites(SITES, { key: 'name', dir: 'desc' }, new Set()).map((s) => s.name);
    expect(descNames).toEqual([...ascNames].reverse());
  });

  test('sorts by done status', () => {
    const done = new Set([3]);
    const ids = sortSites(SITES, { key: 'done', dir: 'desc' }, done).map((s) => s.id);
    expect(ids[0]).toBe(3);
  });
});

describe('filterAndSort', () => {
  test('composes filtering and sorting', () => {
    const out = filterAndSort(
      SITES,
      { query: '', category: 'cultural', status: 'all' },
      { key: 'name', dir: 'asc' },
      new Set(),
    );
    expect(out.map((s) => s.id)).toEqual([4, 1]);
  });
});
