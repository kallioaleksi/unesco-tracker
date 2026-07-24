import { describe, expect, test } from 'bun:test';
import { buildShareUrl, decodeShare, encodeShare, readShareFromHash } from './share.ts';

describe('share codec', () => {
  test('round-trips a typical payload', () => {
    const payload = { name: 'My Visits', ids: [9141, 12501, 676, 351] };
    const encoded = encodeShare(payload);
    const decoded = decodeShare(encoded);
    expect(decoded).toEqual({ name: 'My Visits', ids: [351, 676, 9141, 12501] });
  });

  test('sorts and dedupes ids', () => {
    const decoded = decodeShare(encodeShare({ name: 'x', ids: [5, 5, 1, 3, 1] }));
    expect(decoded?.ids).toEqual([1, 3, 5]);
  });

  test('handles an empty completed set', () => {
    const decoded = decodeShare(encodeShare({ name: 'Empty', ids: [] }));
    expect(decoded).toEqual({ name: 'Empty', ids: [] });
  });

  test('handles unicode names', () => {
    const decoded = decodeShare(encodeShare({ name: 'Sítios 🌍 日本', ids: [1] }));
    expect(decoded?.name).toBe('Sítios 🌍 日本');
  });

  test('handles large ids and long lists', () => {
    const ids = Array.from({ length: 1200 }, (_, i) => (i + 1) * 137);
    const decoded = decodeShare(encodeShare({ name: 'All', ids }));
    expect(decoded?.ids).toEqual(ids);
  });

  test('produces url-safe output (no +/= or padding)', () => {
    const encoded = encodeShare({ name: 'name with spaces & symbols', ids: [1, 2, 3, 999999] });
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  test('stays compact', () => {
    // 200 visited sites should comfortably fit in a URL.
    const ids = Array.from({ length: 200 }, (_, i) => 1000 + i * 5);
    const encoded = encodeShare({ name: 'Trip', ids });
    expect(encoded.length).toBeLessThan(600);
  });

  test('rejects malformed / wrong-version input', () => {
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('!!!not base64!!!')).toBeNull();
    expect(decodeShare('AAAA')).toBeNull(); // version byte 0
  });

  test('builds and reads a share URL round-trip', () => {
    const url = buildShareUrl('https://tracker.example/app#s=old', { name: 'Trip', ids: [42, 7] });
    expect(url.startsWith('https://tracker.example/app#s=')).toBe(true);
    const hash = url.slice(url.indexOf('#'));
    expect(readShareFromHash(hash)).toEqual({ name: 'Trip', ids: [7, 42] });
  });

  test('readShareFromHash returns null when absent', () => {
    expect(readShareFromHash('#other=1')).toBeNull();
    expect(readShareFromHash('')).toBeNull();
  });
});
