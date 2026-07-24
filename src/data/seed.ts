/**
 * A small, curated fallback dataset of iconic World Heritage Sites.
 *
 * This is ONLY used when the live Wikidata fetch fails and no baked dataset is
 * present (e.g. first visit while offline), so the UI is never empty. The
 * canonical source of truth is Wikidata (~1200 sites); ids here are the real
 * Wikidata QID numbers where known so completion carries over once the full
 * list loads. Coordinates/years are approximate.
 */
import type { Site, SiteIndex } from '../types.ts';

export const SEED_SITES: Site[] = [
  { id: 9141, name: 'Taj Mahal', country: 'India', year: 1983, category: 'cultural', lat: 27.1751, lon: 78.0421, wikipediaTitle: 'Taj Mahal' },
  { id: 12501, name: 'Great Wall of China', country: 'China', year: 1987, category: 'cultural', lat: 40.4319, lon: 116.5704, wikipediaTitle: 'Great Wall of China' },
  { id: 676, name: 'Machu Picchu', country: 'Peru', year: 1983, category: 'mixed', lat: -13.1631, lon: -72.545, wikipediaTitle: 'Machu Picchu' },
  { id: 10285, name: 'Colosseum', country: 'Italy', year: 1980, category: 'cultural', lat: 41.8902, lon: 12.4922, wikipediaTitle: 'Colosseum' },
  { id: 5788, name: 'Petra', country: 'Jordan', year: 1985, category: 'cultural', lat: 30.3285, lon: 35.4444, wikipediaTitle: 'Petra' },
  { id: 13217298, name: 'Giza pyramid complex', country: 'Egypt', year: 1979, category: 'cultural', lat: 29.9792, lon: 31.1342, wikipediaTitle: 'Giza pyramid complex' },
  { id: 40780, name: 'Grand Canyon National Park', country: 'United States', year: 1979, category: 'natural', lat: 36.1069, lon: -112.1129, wikipediaTitle: 'Grand Canyon National Park' },
  { id: 351, name: 'Yellowstone National Park', country: 'United States', year: 1978, category: 'natural', lat: 44.6, lon: -110.5, wikipediaTitle: 'Yellowstone National Park' },
  { id: 9202, name: 'Statue of Liberty', country: 'United States', year: 1984, category: 'cultural', lat: 40.6892, lon: -74.0445, wikipediaTitle: 'Statue of Liberty' },
  { id: 131013, name: 'Acropolis of Athens', country: 'Greece', year: 1987, category: 'cultural', lat: 37.9715, lon: 23.7257, wikipediaTitle: 'Acropolis of Athens' },
  { id: 39671, name: 'Stonehenge', country: 'United Kingdom', year: 1986, category: 'cultural', lat: 51.1789, lon: -1.8262, wikipediaTitle: 'Stonehenge' },
  { id: 39496, name: 'Mont-Saint-Michel', country: 'France', year: 1979, category: 'cultural', lat: 48.636, lon: -1.5114, wikipediaTitle: 'Mont-Saint-Michel' },
  { id: 43473, name: 'Angkor', country: 'Cambodia', year: 1992, category: 'cultural', lat: 13.4125, lon: 103.867, wikipediaTitle: 'Angkor' },
  { id: 31427, name: 'Galápagos Islands', country: 'Ecuador', year: 1978, category: 'natural', lat: -0.777, lon: -91.142, wikipediaTitle: 'Galápagos Islands' },
  { id: 5546, name: 'Great Barrier Reef', country: 'Australia', year: 1981, category: 'natural', lat: -18.2871, lon: 147.6992, wikipediaTitle: 'Great Barrier Reef' },
  { id: 193356, name: 'Serengeti National Park', country: 'Tanzania', year: 1981, category: 'natural', lat: -2.3333, lon: 34.8333, wikipediaTitle: 'Serengeti National Park' },
  { id: 13411, name: 'Chichen Itza', country: 'Mexico', year: 1988, category: 'cultural', lat: 20.6843, lon: -88.5678, wikipediaTitle: 'Chichen Itza' },
  { id: 180402, name: 'Yosemite National Park', country: 'United States', year: 1984, category: 'natural', lat: 37.8651, lon: -119.5383, wikipediaTitle: 'Yosemite National Park' },
  { id: 4176, name: 'Cologne Cathedral', country: 'Germany', year: 1996, category: 'cultural', lat: 50.9413, lon: 6.9583, wikipediaTitle: 'Cologne Cathedral' },
  { id: 45178, name: 'Sydney Opera House', country: 'Australia', year: 2007, category: 'cultural', lat: -33.8568, lon: 151.2153, wikipediaTitle: 'Sydney Opera House' },
  { id: 190524, name: 'Hạ Long Bay', country: 'Vietnam', year: 1994, category: 'natural', lat: 20.9101, lon: 107.1839, wikipediaTitle: 'Hạ Long Bay' },
  { id: 641, name: 'Venice', country: 'Italy', year: 1987, category: 'cultural', lat: 45.4408, lon: 12.3155, wikipediaTitle: 'Venice' },
  { id: 48435, name: 'Alhambra', country: 'Spain', year: 1984, category: 'cultural', lat: 37.176, lon: -3.5881, wikipediaTitle: 'Alhambra' },
  { id: 237, name: 'Vatican City', country: 'Vatican City', year: 1984, category: 'cultural', lat: 41.9029, lon: 12.4534, wikipediaTitle: 'Vatican City' },
  { id: 5582, name: 'Cusco', country: 'Peru', year: 1983, category: 'cultural', lat: -13.5319, lon: -71.9675, wikipediaTitle: 'Cusco' },
  { id: 216033, name: 'Mesa Verde National Park', country: 'United States', year: 1978, category: 'cultural', lat: 37.23, lon: -108.46, wikipediaTitle: 'Mesa Verde National Park' },
];

export function seedIndex(): SiteIndex {
  return { sites: SEED_SITES, fetchedAt: new Date().toISOString(), source: 'seed' };
}
