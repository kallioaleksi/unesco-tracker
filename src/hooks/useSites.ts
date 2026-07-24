import { useCallback, useEffect, useRef, useState } from 'react';
import { bestLocal, fetchAndCache, shouldRefresh } from '../lib/sites.ts';
import type { SiteIndex } from '../types.ts';

export interface UseSites {
  index: SiteIndex;
  loading: boolean;
  error: string | null;
  /** Force a fresh fetch from Wikidata. */
  refresh: () => void;
}

/**
 * Loads the site index: shows the best local data immediately, then refreshes
 * from Wikidata in the background when the local data is only a seed or stale.
 */
export function useSites(): UseSites {
  const [index, setIndex] = useState<SiteIndex>(() => bestLocal());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const fresh = await fetchAndCache(controller.signal);
      if (!controller.signal.aborted) setIndex(fresh);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Failed to load sites');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  // Decide once, on mount, based on the initial local data.
  // biome-ignore lint/correctness/useExhaustiveDependencies: run-once mount effect
  useEffect(() => {
    if (shouldRefresh(index)) run();
    return () => abortRef.current?.abort();
  }, []);

  const refresh = useCallback(() => {
    run();
  }, [run]);

  return { index, loading, error, refresh };
}
