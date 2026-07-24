/**
 * Persistence for the user's tracker lists in localStorage.
 *
 * The store is dependency-injected with a `StorageLike` and an id generator so
 * it can be unit-tested with an in-memory backend (`storage.test.ts`). A user
 * may keep several lists (e.g. "Visited", "Wishlist"); one is "active".
 */
import type { TrackerList } from '../types.ts';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const LISTS_KEY = 'unesco:lists:v1';
const ACTIVE_KEY = 'unesco:active-list:v1';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export class ListStore {
  private storage: StorageLike;
  private genId: () => string;
  private now: () => string;

  constructor(
    storage: StorageLike,
    options: { genId?: () => string; now?: () => string } = {},
  ) {
    this.storage = storage;
    this.genId = options.genId ?? uuid;
    this.now = options.now ?? nowIso;
  }

  loadLists(): TrackerList[] {
    try {
      const raw = this.storage.getItem(LISTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as TrackerList[];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (l) => l && typeof l.id === 'string' && Array.isArray(l.completed),
      );
    } catch {
      return [];
    }
  }

  saveLists(lists: TrackerList[]): void {
    this.storage.setItem(LISTS_KEY, JSON.stringify(lists));
  }

  getActiveListId(): string | null {
    return this.storage.getItem(ACTIVE_KEY);
  }

  setActiveListId(id: string): void {
    this.storage.setItem(ACTIVE_KEY, id);
  }

  /** Ensure at least one list exists; returns the guaranteed list set. */
  ensureDefault(name = 'My Visits'): TrackerList[] {
    const lists = this.loadLists();
    if (lists.length > 0) return lists;
    const created = this.createList(name);
    return [created];
  }

  createList(name: string, completed: number[] = []): TrackerList {
    const lists = this.loadLists();
    const list: TrackerList = {
      id: this.genId(),
      name: name.trim() || 'Untitled list',
      completed: dedupeSorted(completed),
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    lists.push(list);
    this.saveLists(lists);
    this.setActiveListId(list.id);
    return list;
  }

  renameList(id: string, name: string): TrackerList[] {
    const lists = this.loadLists().map((l) =>
      l.id === id ? { ...l, name: name.trim() || l.name, updatedAt: this.now() } : l,
    );
    this.saveLists(lists);
    return lists;
  }

  deleteList(id: string): TrackerList[] {
    const lists = this.loadLists().filter((l) => l.id !== id);
    this.saveLists(lists);
    if (this.getActiveListId() === id && lists[0]) this.setActiveListId(lists[0].id);
    return lists;
  }

  /** Toggle a site's completion within a list and return the updated lists. */
  toggleSite(listId: string, siteId: number): TrackerList[] {
    const lists = this.loadLists().map((l) => {
      if (l.id !== listId) return l;
      const set = new Set(l.completed);
      if (set.has(siteId)) set.delete(siteId);
      else set.add(siteId);
      return { ...l, completed: dedupeSorted([...set]), updatedAt: this.now() };
    });
    this.saveLists(lists);
    return lists;
  }

  /** Replace a list's completed set wholesale (used when importing a share). */
  setCompleted(listId: string, completed: number[]): TrackerList[] {
    const lists = this.loadLists().map((l) =>
      l.id === listId
        ? { ...l, completed: dedupeSorted(completed), updatedAt: this.now() }
        : l,
    );
    this.saveLists(lists);
    return lists;
  }
}

/** Sort ascending and remove duplicates — the canonical form for `completed`. */
export function dedupeSorted(ids: number[]): number[] {
  return [...new Set(ids)].filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b);
}

/** Default store backed by the browser's localStorage. */
export function browserStore(): ListStore {
  return new ListStore(localStorage);
}
