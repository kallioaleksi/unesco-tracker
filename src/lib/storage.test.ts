import { beforeEach, describe, expect, test } from 'bun:test';
import { ListStore, type StorageLike, dedupeSorted } from './storage.ts';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

function makeStore() {
  let counter = 0;
  const storage = new MemoryStorage();
  const store = new ListStore(storage, {
    genId: () => `list-${++counter}`,
    now: () => '2026-01-01T00:00:00.000Z',
  });
  return { store, storage };
}

describe('ListStore', () => {
  let ctx: ReturnType<typeof makeStore>;
  beforeEach(() => {
    ctx = makeStore();
  });

  test('starts empty and ensureDefault creates one active list', () => {
    expect(ctx.store.loadLists()).toEqual([]);
    const lists = ctx.store.ensureDefault('Visited');
    expect(lists).toHaveLength(1);
    expect(lists[0]?.name).toBe('Visited');
    expect(ctx.store.getActiveListId()).toBe('list-1');
  });

  test('creates multiple lists and switches active', () => {
    ctx.store.createList('A');
    const b = ctx.store.createList('B');
    expect(ctx.store.loadLists().map((l) => l.name)).toEqual(['A', 'B']);
    expect(ctx.store.getActiveListId()).toBe(b.id);
  });

  test('toggles site completion on and off', () => {
    const l = ctx.store.createList('Trip');
    ctx.store.toggleSite(l.id, 9141);
    ctx.store.toggleSite(l.id, 351);
    ctx.store.toggleSite(l.id, 9141); // toggle off
    const lists = ctx.store.loadLists();
    expect(lists[0]?.completed).toEqual([351]);
  });

  test('rename and delete lists, reassigning active', () => {
    const a = ctx.store.createList('A');
    const b = ctx.store.createList('B');
    ctx.store.renameList(a.id, 'Alpha');
    expect(ctx.store.loadLists().find((l) => l.id === a.id)?.name).toBe('Alpha');
    ctx.store.setActiveListId(b.id);
    ctx.store.deleteList(b.id);
    expect(ctx.store.loadLists()).toHaveLength(1);
    expect(ctx.store.getActiveListId()).toBe(a.id);
  });

  test('setCompleted replaces the set (share import)', () => {
    const l = ctx.store.createList('Imported');
    ctx.store.setCompleted(l.id, [3, 1, 2, 2]);
    expect(ctx.store.loadLists()[0]?.completed).toEqual([1, 2, 3]);
  });

  test('survives corrupt storage', () => {
    ctx.storage.setItem('unesco:lists:v1', '{not json');
    expect(ctx.store.loadLists()).toEqual([]);
  });
});

describe('dedupeSorted', () => {
  test('sorts, dedupes and drops invalid ids', () => {
    expect(dedupeSorted([5, 1, 5, 3, -2, 0, 2.5])).toEqual([1, 3, 5]);
  });
});
