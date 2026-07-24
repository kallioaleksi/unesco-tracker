import { useCallback, useMemo, useState } from 'react';
import { type ListStore, browserStore } from '../lib/storage.ts';
import type { SharePayload } from '../lib/share.ts';
import type { TrackerList } from '../types.ts';

export interface UseLists {
  lists: TrackerList[];
  activeId: string;
  active: TrackerList | undefined;
  completed: Set<number>;
  selectList: (id: string) => void;
  createList: (name: string) => void;
  renameActive: (name: string) => void;
  deleteActive: () => void;
  toggleSite: (siteId: number) => void;
  clearActive: () => void;
  importShare: (payload: SharePayload) => void;
}

function initialState(store: ListStore): { lists: TrackerList[]; activeId: string } {
  const lists = store.ensureDefault();
  const activeId = store.getActiveListId() ?? lists[0]?.id ?? '';
  return { lists, activeId };
}

export function useLists(): UseLists {
  const store = useMemo(() => browserStore(), []);
  const [{ lists, activeId }, setState] = useState(() => initialState(store));

  const active = useMemo(() => lists.find((l) => l.id === activeId), [lists, activeId]);
  const completed = useMemo(() => new Set(active?.completed ?? []), [active]);

  const selectList = useCallback(
    (id: string) => {
      store.setActiveListId(id);
      setState((s) => ({ ...s, activeId: id }));
    },
    [store],
  );

  const createList = useCallback(
    (name: string) => {
      const created = store.createList(name);
      setState({ lists: store.loadLists(), activeId: created.id });
    },
    [store],
  );

  const renameActive = useCallback(
    (name: string) => {
      const lists = store.renameList(activeId, name);
      setState((s) => ({ ...s, lists }));
    },
    [store, activeId],
  );

  const deleteActive = useCallback(() => {
    store.deleteList(activeId);
    const remaining = store.ensureDefault();
    const nextActive = store.getActiveListId() ?? remaining[0]?.id ?? '';
    store.setActiveListId(nextActive);
    setState({ lists: remaining, activeId: nextActive });
  }, [store, activeId]);

  const toggleSite = useCallback(
    (siteId: number) => {
      const lists = store.toggleSite(activeId, siteId);
      setState((s) => ({ ...s, lists }));
    },
    [store, activeId],
  );

  const clearActive = useCallback(() => {
    const lists = store.setCompleted(activeId, []);
    setState((s) => ({ ...s, lists }));
  }, [store, activeId]);

  const importShare = useCallback(
    (payload: SharePayload) => {
      const created = store.createList(payload.name || 'Shared list', payload.ids);
      setState({ lists: store.loadLists(), activeId: created.id });
    },
    [store],
  );

  return {
    lists,
    activeId,
    active,
    completed,
    selectList,
    createList,
    renameActive,
    deleteActive,
    toggleSite,
    clearActive,
    importShare,
  };
}
