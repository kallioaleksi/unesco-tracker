import { describe, expect, test } from 'bun:test';
import { categoryFromCriteria, parsePoint, parseWikidataBindings } from './wikidata.ts';

describe('parsePoint', () => {
  test('parses WKT point as lat/lon', () => {
    expect(parsePoint('Point(78.0421 27.1751)')).toEqual({ lon: 78.0421, lat: 27.1751 });
    expect(parsePoint('Point(-72.545 -13.1631)')).toEqual({ lon: -72.545, lat: -13.1631 });
  });
  test('returns undefined for garbage', () => {
    expect(parsePoint('nope')).toBeUndefined();
  });
});

describe('categoryFromCriteria', () => {
  test('cultural / natural / mixed', () => {
    expect(categoryFromCriteria([1, 3, 6])).toBe('cultural');
    expect(categoryFromCriteria([7, 9])).toBe('natural');
    expect(categoryFromCriteria([3, 8])).toBe('mixed');
    expect(categoryFromCriteria([])).toBe('cultural'); // default
  });
});

describe('parseWikidataBindings', () => {
  const response = {
    results: {
      bindings: [
        // Taj Mahal — cultural, two criterion rows merge into one site.
        {
          site: { type: 'uri', value: 'http://www.wikidata.org/entity/Q9141' },
          siteLabel: { type: 'literal', value: 'Taj Mahal' },
          countryLabel: { type: 'literal', value: 'India' },
          coord: { type: 'literal', value: 'Point(78.0421 27.1751)' },
          start: { type: 'literal', value: '1983-01-01T00:00:00Z' },
          critLabel: { type: 'literal', value: 'World Heritage selection criterion (i)' },
          article: { type: 'uri', value: 'https://en.wikipedia.org/wiki/Taj_Mahal' },
        },
        {
          site: { type: 'uri', value: 'http://www.wikidata.org/entity/Q9141' },
          siteLabel: { type: 'literal', value: 'Taj Mahal' },
          critLabel: { type: 'literal', value: 'World Heritage selection criterion (iii)' },
        },
        // Transnational natural site with two country rows.
        {
          site: { type: 'uri', value: 'http://www.wikidata.org/entity/Q200' },
          siteLabel: { type: 'literal', value: 'Border Park' },
          countryLabel: { type: 'literal', value: 'Norway' },
          critLabel: { type: 'literal', value: 'natural criterion (vii)' },
        },
        {
          site: { type: 'uri', value: 'http://www.wikidata.org/entity/Q200' },
          siteLabel: { type: 'literal', value: 'Border Park' },
          countryLabel: { type: 'literal', value: 'Sweden' },
        },
      ],
    },
  };

  test('merges rows by site id', () => {
    const sites = parseWikidataBindings(response);
    expect(sites).toHaveLength(2);
  });

  test('extracts fields for a cultural site', () => {
    const taj = parseWikidataBindings(response).find((s) => s.id === 9141);
    expect(taj).toMatchObject({
      id: 9141,
      name: 'Taj Mahal',
      country: 'India',
      year: 1983,
      category: 'cultural',
      wikipediaTitle: 'Taj Mahal',
    });
    expect(taj?.lat).toBeCloseTo(27.1751, 3);
  });

  test('concatenates distinct countries for transnational sites', () => {
    const park = parseWikidataBindings(response).find((s) => s.id === 200);
    expect(park?.country).toBe('Norway, Sweden');
    expect(park?.category).toBe('natural');
  });

  test('skips QID-only country labels', () => {
    const sites = parseWikidataBindings({
      results: {
        bindings: [
          {
            site: { type: 'uri', value: 'http://www.wikidata.org/entity/Q5' },
            siteLabel: { type: 'literal', value: 'X' },
            countryLabel: { type: 'literal', value: 'Q999' },
          },
        ],
      },
    });
    expect(sites[0]?.country).toBe('');
  });

  test('sorts output by name', () => {
    const names = parseWikidataBindings(response).map((s) => s.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });
});
