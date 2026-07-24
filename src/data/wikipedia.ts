/**
 * Lazily loads a short description of a site from the English Wikipedia REST
 * summary API. Called when an accordion row is expanded, and cached in
 * localStorage so a site is only ever fetched once.
 */
import type { SiteSummary } from '../types.ts';

const SUMMARY_ENDPOINT = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const CACHE_PREFIX = 'unesco:summary:';

interface WikiSummaryResponse {
  extract?: string;
  content_urls?: { desktop?: { page?: string } };
  thumbnail?: { source?: string };
  title?: string;
}

function cacheKey(title: string): string {
  return CACHE_PREFIX + title;
}

function readCache(title: string): SiteSummary | null {
  try {
    const raw = localStorage.getItem(cacheKey(title));
    return raw ? (JSON.parse(raw) as SiteSummary) : null;
  } catch {
    return null;
  }
}

function writeCache(title: string, summary: SiteSummary): void {
  try {
    localStorage.setItem(cacheKey(title), JSON.stringify(summary));
  } catch {
    // Quota exceeded or storage disabled — descriptions just won't be cached.
  }
}

/**
 * Fetch a one-paragraph summary for a Wikipedia article title.
 * Returns cached results instantly; otherwise hits the REST API.
 */
export async function fetchSummary(title: string, signal?: AbortSignal): Promise<SiteSummary> {
  const cached = readCache(title);
  if (cached) return cached;

  const url = SUMMARY_ENDPOINT + encodeURIComponent(title.replace(/ /g, '_'));
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!res.ok) {
    throw new Error(`Wikipedia summary failed: HTTP ${res.status}`);
  }
  const json = (await res.json()) as WikiSummaryResponse;

  const summary: SiteSummary = {
    extract: json.extract?.trim() || 'No description available.',
  };
  const page = json.content_urls?.desktop?.page;
  if (page) summary.pageUrl = page;
  const thumb = json.thumbnail?.source;
  if (thumb) summary.thumbnail = thumb;

  writeCache(title, summary);
  return summary;
}

/** Build a canonical Wikipedia article URL from a title. */
export function wikipediaUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}
