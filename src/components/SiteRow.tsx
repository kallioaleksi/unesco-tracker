import { memo, useEffect, useState } from 'react';
import { fetchSummary, wikipediaUrl } from '../data/wikipedia.ts';
import type { Site, SiteSummary } from '../types.ts';

interface SiteRowProps {
  site: Site;
  done: boolean;
  expanded: boolean;
  onToggleDone: (id: number) => void;
  onToggleExpand: (id: number) => void;
  colSpan: number;
}

const CATEGORY_LABEL: Record<Site['category'], string> = {
  cultural: 'Cultural',
  natural: 'Natural',
  mixed: 'Mixed',
};

function useSummary(title: string | undefined, enabled: boolean) {
  const [summary, setSummary] = useState<SiteSummary | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  useEffect(() => {
    if (!enabled || !title || summary) return;
    const controller = new AbortController();
    setState('loading');
    fetchSummary(title, controller.signal)
      .then((s) => {
        if (!controller.signal.aborted) {
          setSummary(s);
          setState('idle');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error');
      });
    return () => controller.abort();
  }, [enabled, title, summary]);

  return { summary, state };
}

function SiteRowImpl({
  site,
  done,
  expanded,
  onToggleDone,
  onToggleExpand,
  colSpan,
}: SiteRowProps) {
  const { summary, state } = useSummary(site.wikipediaTitle, expanded);
  const detailId = `detail-${site.id}`;

  return (
    <>
      <tr className={`site-row${done ? ' done' : ''}`}>
        <td>
          <input
            type="checkbox"
            className="done-checkbox"
            checked={done}
            onChange={() => onToggleDone(site.id)}
            aria-label={`Mark ${site.name} as visited`}
          />
        </td>
        <td className="name-cell">
          <button
            type="button"
            className="name-btn"
            aria-expanded={expanded}
            aria-controls={detailId}
            onClick={() => onToggleExpand(site.id)}
          >
            <span className="arrow">{expanded ? '▾' : '▸'}</span>
            {site.name}
          </button>
        </td>
        <td>{site.country || '—'}</td>
        <td>{site.year ?? '—'}</td>
        <td>
          <span className={`chip ${site.category}`}>{CATEGORY_LABEL[site.category]}</span>
        </td>
      </tr>
      {expanded && (
        <tr className="detail-row">
          <td id={detailId} colSpan={colSpan}>
            <div className="detail">
              {summary?.thumbnail && (
                <img
                  className="thumb"
                  src={summary.thumbnail}
                  alt={site.name}
                  loading="lazy"
                />
              )}
              {state === 'loading' && (
                <p className="extract">
                  <span className="spinner" /> Loading description…
                </p>
              )}
              {state === 'error' && (
                <p className="extract">Could not load a description for this site.</p>
              )}
              {summary && <p className="extract">{summary.extract}</p>}
              {!site.wikipediaTitle && state === 'idle' && !summary && (
                <p className="extract">No linked Wikipedia article for this site.</p>
              )}

              <ul className="meta-list">
                {site.year && <li>Inscribed {site.year}</li>}
                <li>{CATEGORY_LABEL[site.category]}</li>
                {site.country && <li>{site.country}</li>}
                {site.lat !== undefined && site.lon !== undefined && (
                  <li>
                    {site.lat.toFixed(3)}, {site.lon.toFixed(3)}
                  </li>
                )}
              </ul>

              <div className="links">
                {site.wikipediaTitle && (
                  <a
                    href={summary?.pageUrl ?? wikipediaUrl(site.wikipediaTitle)}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    Wikipedia ↗
                  </a>
                )}
                {site.lat !== undefined && site.lon !== undefined && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${site.lat}&mlon=${site.lon}#map=9/${site.lat}/${site.lon}`}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    Map ↗
                  </a>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export const SiteRow = memo(SiteRowImpl);
