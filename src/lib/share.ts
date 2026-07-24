/**
 * Compact, URL-safe encoding of a shared list state.
 *
 * A share captures a list name plus the set of completed site ids. Ids are the
 * numeric Wikidata QIDs; we sort them, delta-encode the gaps as LEB128 varints,
 * and base64url the result. This is independent of dataset ordering (unlike a
 * bitset) and stays short — a few hundred visited sites fit in a normal URL.
 *
 * Wire format (bytes, then base64url):
 *   [version=1][nameLen varint][name utf8][count varint][delta varint...]
 *
 * Fully pure and unit-tested in `share.test.ts`.
 */
import { dedupeSorted } from './storage.ts';

export const SHARE_VERSION = 1;
/** Hash param used to carry a share in the URL, e.g. `#s=...`. */
export const SHARE_HASH_KEY = 's';

export interface SharePayload {
  name: string;
  ids: number[];
}

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_LOOKUP: Record<string, number> = {};
for (let i = 0; i < B64_ALPHABET.length; i++) B64_LOOKUP[B64_ALPHABET[i] as string] = i;

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] as number;
    const b1 = i + 1 < bytes.length ? (bytes[i + 1] as number) : undefined;
    const b2 = i + 2 < bytes.length ? (bytes[i + 2] as number) : undefined;
    out += B64_ALPHABET[b0 >> 2];
    out += B64_ALPHABET[((b0 & 0x03) << 4) | ((b1 ?? 0) >> 4)];
    if (b1 === undefined) break;
    out += B64_ALPHABET[((b1 & 0x0f) << 2) | ((b2 ?? 0) >> 6)];
    if (b2 === undefined) break;
    out += B64_ALPHABET[b2 & 0x3f];
  }
  return out;
}

function base64UrlToBytes(str: string): Uint8Array {
  const clean = str.replace(/[^A-Za-z0-9\-_]/g, '');
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_LOOKUP[clean[i] as string];
    const c1 = B64_LOOKUP[clean[i + 1] as string];
    if (c0 === undefined || c1 === undefined) break;
    out.push((c0 << 2) | (c1 >> 4));
    const c2 = B64_LOOKUP[clean[i + 2] as string];
    if (c2 === undefined) break;
    out.push(((c1 & 0x0f) << 4) | (c2 >> 2));
    const c3 = B64_LOOKUP[clean[i + 3] as string];
    if (c3 === undefined) break;
    out.push(((c2 & 0x03) << 6) | c3);
  }
  return Uint8Array.from(out);
}

function pushVarint(out: number[], value: number): void {
  let v = value >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
}

function readVarint(bytes: Uint8Array, pos: number): [value: number, next: number] {
  let result = 0;
  let shift = 0;
  let p = pos;
  while (p < bytes.length) {
    const byte = bytes[p++] as number;
    result |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) return [result >>> 0, p];
    shift += 7;
  }
  throw new Error('truncated varint');
}

/** Encode a share payload to a URL-safe string. */
export function encodeShare(payload: SharePayload): string {
  const ids = dedupeSorted(payload.ids);
  const bytes: number[] = [SHARE_VERSION];

  const nameBytes = new TextEncoder().encode(payload.name.slice(0, 120));
  pushVarint(bytes, nameBytes.length);
  for (const b of nameBytes) bytes.push(b);

  pushVarint(bytes, ids.length);
  let prev = 0;
  for (const id of ids) {
    pushVarint(bytes, id - prev);
    prev = id;
  }

  return bytesToBase64Url(Uint8Array.from(bytes));
}

/** Decode a share string. Returns null on any malformed input. */
export function decodeShare(encoded: string): SharePayload | null {
  try {
    const bytes = base64UrlToBytes(encoded);
    if (bytes.length < 1 || bytes[0] !== SHARE_VERSION) return null;
    let pos = 1;

    const [nameLen, afterNameLen] = readVarint(bytes, pos);
    pos = afterNameLen;
    const nameBytes = bytes.subarray(pos, pos + nameLen);
    if (nameBytes.length !== nameLen) return null;
    const name = new TextDecoder().decode(nameBytes);
    pos += nameLen;

    const [count, afterCount] = readVarint(bytes, pos);
    pos = afterCount;

    const ids: number[] = [];
    let prev = 0;
    for (let i = 0; i < count; i++) {
      const [delta, next] = readVarint(bytes, pos);
      pos = next;
      prev += delta;
      ids.push(prev);
    }
    return { name, ids };
  } catch {
    return null;
  }
}

/** Build the full shareable URL for the current page + payload. */
export function buildShareUrl(baseUrl: string, payload: SharePayload): string {
  const clean = baseUrl.split('#')[0];
  return `${clean}#${SHARE_HASH_KEY}=${encodeShare(payload)}`;
}

/** Extract a share payload from a location hash, if present. */
export function readShareFromHash(hash: string): SharePayload | null {
  const raw = hash.replace(/^#/, '');
  const params = new URLSearchParams(raw);
  const value = params.get(SHARE_HASH_KEY);
  return value ? decodeShare(value) : null;
}
