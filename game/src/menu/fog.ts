/**
 * What is still dark on the map you open. The two know Concrete, so it lies open from the start. Everything outside of it is dark until you have been there:
 * a town as you walk through it, and the highway once you have come along it (Chris, Dec 30, 2026). What you have seen is yours alone, like the places on your phone.
 * Pure rules, no page. `menu/model.ts` lays it over the land, `phone/map.ts` over the picture on your phone.
 */
import { SR20 } from '../travel/route';
import { TOWNS, halfOf, type PlaceId } from '../world/places';

/** The towns they know. */
export const KNOWN: ReadonlySet<PlaceId> = new Set<PlaceId>(['concrete']);
/** One bit for each cell this wide (m), and how far you see around you. */
export const CELL = 16, SEES = 80;
export type Seen = Uint8Array;
/** So many cells to a side of a town, and of what is known of one. */
export const sideOf = (id: PlaceId) => Math.ceil(TOWNS[id].size / CELL), across = (s: Seen) => Math.floor(Math.sqrt(s.length * 8));
export const newSeen = (id: PlaceId): Seen => new Uint8Array(Math.ceil(sideOf(id) ** 2 / 8));
export const has = (s: Seen, i: number, j: number, SIDE = across(s)) => i >= 0 && j >= 0 && i < SIDE && j < SIDE && !!(s[(j * SIDE + i) >> 3] & (1 << ((j * SIDE + i) & 7)));
/** The middle of a cell, from the middle of its town (m), which has so many to a `side`. */
export const middle = (i: number, side: number) => (i + 0.5 - side / 2) * CELL;
/** You stand here. True if any of it is new. */
export function see(s: Seen, x: number, z: number, r = SEES): boolean {
  let fresh = false; const SIDE = across(s), n = (v: number) => Math.floor(v / CELL + SIDE / 2), lo = (v: number) => Math.max(0, n(v - r)), hi = (v: number) => Math.min(SIDE - 1, n(v + r));
  for (let j = lo(z); j <= hi(z); j++) for (let i = lo(x); i <= hi(x); i++) { if (has(s, i, j, SIDE) || Math.hypot(middle(i, SIDE) - x, middle(j, SIDE) - z) > r) continue; s[(j * SIDE + i) >> 3] |= 1 << ((j * SIDE + i) & 7); fresh = true; }
  return fresh;
}
/** As it is kept in a save, and back. Nonsense is nothing seen. */
export const packed = (s: Seen): string => btoa(String.fromCharCode(...s));
export function unpacked(v: unknown, id: PlaceId): Seen { const s = newSeen(id), BYTES = s.length; if (typeof v !== 'string') return s; try { const t = atob(v); if (t.length === BYTES) for (let i = 0; i < BYTES; i++) s[i] = t.charCodeAt(i); } catch { /* not ours */ } return s; }
export type SeenAll = Partial<Record<PlaceId, string>>;
export const seenOf = (v: unknown): SeenAll => Object.fromEntries((Object.keys(TOWNS) as PlaceId[]).flatMap((id) => { const t = v && typeof v === 'object' ? (v as Record<string, unknown>)[id] : undefined; return typeof t === 'string' && t.length < 1e4 ? [[id, packed(unpacked(t, id))]] : []; }));
/** For saves from before there was any of it: where you have looked through something ("counter:71.0,212.4"), and other spots you must have been at. */
export function fromBefore(id: PlaceId, looked: readonly string[], spots: readonly { x: number; z: number }[]): Seen {
  const s = newSeen(id); for (const k of looked) { const m = /:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(k); if (m) see(s, +m[1], +m[2]); } for (const p of spots) see(s, p.x, p.z); return s;
}

/** The part of the big map where anything can be open: metres from the middle of Concrete, and the steps it is drawn in. Outside of it all is dark. */
export const FOG = { x: -halfOf('concrete') - 736, z: -halfOf('concrete') - 736, step: 14, across: 1024, down: 656 } as const;
const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** How open each step is, 0 dark to 255. `driven`: you have come along the highway. */
export function clearing(seen: Partial<Record<PlaceId, Seen>>, driven: boolean): Uint8Array {
  const out = new Uint8Array(FOG.across * FOG.down), X = (i: number) => FOG.x + (i + 0.5) * FOG.step, Z = (j: number) => FOG.z + (j + 0.5) * FOG.step;
  const each = (x0: number, z0: number, x1: number, z1: number, open: (x: number, z: number) => number) => {
    const i1 = Math.min(FOG.across - 1, Math.ceil((x1 - FOG.x) / FOG.step)), j1 = Math.min(FOG.down - 1, Math.ceil((z1 - FOG.z) / FOG.step));
    for (let j = Math.max(0, Math.floor((z0 - FOG.z) / FOG.step)); j <= j1; j++) for (let i = Math.max(0, Math.floor((x0 - FOG.x) / FOG.step)); i <= i1; i++) { const v = Math.round(open(X(i), Z(j)) * 255), at = j * FOG.across + i; if (v > out[at]) out[at] = v; }
  }, dab = (x: number, z: number, full: number, none: number) => each(x - none, z - none, x + none, z + none, (a, b) => 1 - smooth(full, none, Math.hypot(a - x, b - z)));
  for (const id of KNOWN) { const t = TOWNS[id], EDGE = halfOf(id), far = EDGE + 300; each(t.x - far, t.z - far, t.x + far, t.z + far, (x, z) => 1 - smooth(20, 300, Math.hypot(Math.max(0, Math.abs(x - t.x) - EDGE), Math.max(0, Math.abs(z - t.z) - EDGE)))); }
  if (driven) { let left = 0; SR20.points.forEach(([x, z], n) => { const [a, b] = SR20.points[Math.max(0, n - 1)], long = Math.hypot(x - a, z - b); for (; left <= long; left += 60) { const k = long ? left / long : 0; dab(a + (x - a) * k, b + (z - b) * k, 60, 240); } left -= long; }); }
  for (const id of Object.keys(seen) as PlaceId[]) { const s = seen[id]!, t = TOWNS[id], SIDE = across(s); if (KNOWN.has(id)) continue; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) if (has(s, i, j, SIDE)) dab(t.x + middle(i, SIDE), t.z + middle(j, SIDE), 6, 42); }
  return out;
}
/** How open it is there, 0 to 1. `x`, `z`: from the middle of Concrete (m). */
export const openAt = (map: Uint8Array, x: number, z: number): number => { const i = Math.floor((x - FOG.x) / FOG.step), j = Math.floor((z - FOG.z) / FOG.step); return i < 0 || j < 0 || i >= FOG.across || j >= FOG.down ? 0 : map[j * FOG.across + i] / 255; };
