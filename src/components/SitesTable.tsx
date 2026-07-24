import { SiteRow } from './SiteRow.tsx';
import type { Site, SortKey, SortState } from '../types.ts';

interface SitesTableProps {
  sites: Site[];
  completed: Set<number>;
  sort: SortState;
  onSort: (key: SortKey) => void;
  onToggleDone: (id: number) => void;
  expanded: Set<number>;
  onToggleExpand: (id: number) => void;
}

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'done', label: '✓' },
  { key: 'name', label: 'Site' },
  { key: 'country', label: 'Country' },
  { key: 'year', label: 'Year' },
  { key: 'category', label: 'Type' },
];

const COL_SPAN = COLUMNS.length;

export function SitesTable({
  sites,
  completed,
  sort,
  onSort,
  onToggleDone,
  expanded,
  onToggleExpand,
}: SitesTableProps) {
  return (
    <div className="table-wrap">
      <table className="sites">
        <thead>
          <tr>
            {COLUMNS.map((col) => {
              const active = sort.key === col.key;
              return (
                <th
                  key={col.key}
                  className="sortable"
                  onClick={() => onSort(col.key)}
                  aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  {col.label}{' '}
                  <span className="arrow">{active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sites.map((site) => (
            <SiteRow
              key={site.id}
              site={site}
              done={completed.has(site.id)}
              expanded={expanded.has(site.id)}
              onToggleDone={onToggleDone}
              onToggleExpand={onToggleExpand}
              colSpan={COL_SPAN}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
