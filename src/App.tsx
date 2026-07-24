import { useCallback, useEffect, useMemo, useState } from 'react';
import { ListManager } from './components/ListManager.tsx';
import { ShareButton } from './components/ShareButton.tsx';
import { SitesTable } from './components/SitesTable.tsx';
import { Stats } from './components/Stats.tsx';
import { useLists } from './hooks/useLists.ts';
import { useSites } from './hooks/useSites.ts';
import { filterAndSort } from './lib/search.ts';
import { type SharePayload, readShareFromHash } from './lib/share.ts';
import type { Filters, SiteCategory, SortKey, SortState } from './types.ts';

const DEFAULT_FILTERS: Filters = { query: '', category: 'all', status: 'all' };
const DEFAULT_SORT: SortState = { key: 'name', dir: 'asc' };

export function App() {
  const sites = useSites();
  const lists = useLists();

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [pendingShare, setPendingShare] = useState<SharePayload | null>(null);

  // Detect an incoming share link on first load.
  useEffect(() => {
    const payload = readShareFromHash(window.location.hash);
    if (payload) {
      setPendingShare(payload);
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const visible = useMemo(
    () => filterAndSort(sites.index.sites, filters, sort, lists.completed),
    [sites.index.sites, filters, sort, lists.completed],
  );

  const onSort = useCallback((key: SortKey) => {
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );
  }, []);

  const onToggleExpand = useCallback((id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const importShare = () => {
    if (pendingShare) {
      lists.importShare(pendingShare);
      setPendingShare(null);
    }
  };

  const total = sites.index.sites.length;
  const doneCount = useMemo(
    () => sites.index.sites.reduce((n, s) => n + (lists.completed.has(s.id) ? 1 : 0), 0),
    [sites.index.sites, lists.completed],
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <span aria-hidden="true">🌍</span> UNESCO World Heritage Tracker
        </h1>
        <p className="subtitle">
          Tick off the sites you've visited. Data from Wikidata &amp; Wikipedia, stored locally in
          your browser.
        </p>
      </header>

      {pendingShare && (
        <div className="banner warn">
          <span className="grow">
            Someone shared the list <b>{pendingShare.name}</b> with {pendingShare.ids.length} sites.
            Import it as a new list?
          </span>
          <button type="button" className="btn btn-sm btn-primary" onClick={importShare}>
            Import
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setPendingShare(null)}>
            Dismiss
          </button>
        </div>
      )}

      {sites.error && (
        <div className="banner warn">
          <span className="grow">
            Couldn't load the live list from Wikidata ({sites.error}). Showing{' '}
            {sites.index.source === 'seed' ? 'a small offline sample' : 'cached data'}.
          </span>
          <button type="button" className="btn btn-sm" onClick={sites.refresh}>
            Retry
          </button>
        </div>
      )}

      <div className="toolbar">
        <ListManager lists={lists} />
        <ShareButton list={lists.active} />
      </div>

      <div className="toolbar">
        <input
          className="control search-input"
          type="search"
          placeholder="Search by name or country…"
          value={filters.query}
          onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
          aria-label="Search sites"
        />
        <select
          className="control"
          value={filters.category}
          onChange={(e) =>
            setFilters((f) => ({ ...f, category: e.target.value as SiteCategory | 'all' }))
          }
          aria-label="Filter by category"
        >
          <option value="all">All types</option>
          <option value="cultural">Cultural</option>
          <option value="natural">Natural</option>
          <option value="mixed">Mixed</option>
        </select>
        <select
          className="control"
          value={filters.status}
          onChange={(e) =>
            setFilters((f) => ({ ...f, status: e.target.value as Filters['status'] }))
          }
          aria-label="Filter by status"
        >
          <option value="all">All sites</option>
          <option value="done">Visited</option>
          <option value="todo">Not visited</option>
        </select>
        {sites.loading && (
          <span style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>
            <span className="spinner" /> Updating from Wikidata…
          </span>
        )}
      </div>

      <Stats total={total} done={doneCount} visibleCount={visible.length} />

      {visible.length === 0 ? (
        <p className="empty">No sites match your filters.</p>
      ) : (
        <SitesTable
          sites={visible}
          completed={lists.completed}
          sort={sort}
          onSort={onSort}
          onToggleDone={lists.toggleSite}
          expanded={expanded}
          onToggleExpand={onToggleExpand}
        />
      )}

      <footer className="footer">
        <p>
          {sites.index.source === 'wikidata' && 'Live data from Wikidata. '}
          {sites.index.source === 'baked' && 'Bundled dataset. '}
          {sites.index.source === 'seed' && 'Offline sample data. '}
          Descriptions from Wikipedia. Your progress never leaves your browser.
        </p>
      </footer>
    </div>
  );
}
