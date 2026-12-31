/**
 * The Old Bridge at the end of town: one wide, flat arch of white concrete from bank to bank. Two ribs carry it, solid with the deck in the middle and open toward the ends, where columns hold the road up;
 * a square tower stands on each bank, with a short way over the bank behind it. Pure rules, no drawing: the shape, what a body bumps into under it, and what stops a shot. `archView.ts` draws it.
 * Everything is measured along the deck (`t`, m from its first end), to its side, and down from the top of the road, which stays exactly where the deck is.
 */
import { DECK_TOP, type Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { RAIL, RAIL_THICK, piers, type Deck } from './solid';

type GroundAt = (x: number, z: number) => number;
/** Where the arch stands: its middle along the deck, and half its width between the towers (m). */
export type Arch = { mid: number; half: number };
/** How far the ribs' and the columns' outer faces are under the edge of the deck, how wide a rib is, and how thick a column (m). */
export const INSET = 0.45, RIB = 1.15, COLUMN = 0.8;
/** The arch's underside at its top and at the towers, over the road (m). */
const CROWN = -3.1, SPRING = -14.3;
/** Between two brackets, and how many of those on each side of the middle are solid, and how many there are between two columns. */
export const BAY = 2.5, SOLID = 4, OPENING = 2;
/** The small arches between the columns: their tops and where they start. The deck's edge over them is this deep. */
export const LITTLE = { crown: -1.55, spring: -2.9 }, EDGE = -0.5;
/** Along the road, how thick a tower is, and how far it and its foot stand out past the ribs. */
export const TOWER = 3.6, OUT = 0.12, FOOT = 0.3;
/** How far into the ground everything goes, and how low a rib must hang for a head to hit it. */
const DEEP = 1, HEAD = 1.95;

/** The underside of the ribs at `t`, over the road, and their top: thicker toward the towers. */
export const inner = (a: Arch, t: number) => CROWN + (SPRING - CROWN) * ((t - a.mid) / a.half) ** 2;
export const outer = (a: Arch, t: number) => inner(a, t) + 1.85 + 0.75 * ((t - a.mid) / a.half) ** 2;
/** Where the columns on the arch stand along the deck. */
export const columns = (a: Arch): number[] => { const all: number[] = []; for (let n = SOLID + OPENING; n * BAY < a.half - 0.1; n += OPENING) all.push(a.mid - n * BAY, a.mid + n * BAY); return all.sort((p, q) => p - q); };
/** The two towers, from and to along the deck. The arch is between them. */
export const towers = (a: Arch): [number, number][] => [[a.mid - a.half - TOWER, a.mid - a.half], [a.mid + a.half, a.mid + a.half + TOWER]];
/** The ways over the banks, each from its tower to the end of the bridge, as the spots of its brackets; and which of those have legs under them. The last leg is a wall, and it is solid from there on. */
export function banks(a: Arch, length: number): { at: number[]; legs: number[]; wall: number }[] {
  return towers(a).map(([from, to], i) => {
    const start = i ? to : from, end = i ? length : 0, n = Math.max(1, Math.round(Math.abs(end - start) / BAY)), at = Array.from({ length: n + 1 }, (_, k) => start + ((end - start) * k) / n), legs: number[] = [];
    let k = 4; for (; k + 4 < n; k += 4) legs.push(at[k]);
    return { at, legs, wall: at[Math.min(k, n - 1)] };
  });
}
/** Where every bracket under the edge and every joint of the parapet is, along the deck; none at the towers. */
export const joints = (a: Arch, length: number): number[] => { const [l, r] = banks(a, length), n = Math.round(a.half / BAY); return [...l.at.slice(1), ...Array.from({ length: n * 2 - 1 }, (_, k) => a.mid + (k + 1 - n) * BAY), ...r.at.slice(1)].sort((p, q) => p - q); };

const level = (d: Deck, t: number) => d.y0 + ((d.y1 - d.y0) * t) / d.length + DECK_TOP;
const spot = (d: Deck, t: number, side: number): Pt => ({ x: d.x + d.ux * t - d.uz * side, z: d.z + d.uz * t + d.ux * side });
const box = (d: Deck, t0: number, t1: number, s0: number, s1: number): Pt[] => [spot(d, t0, s0), spot(d, t1, s0), spot(d, t1, s1), spot(d, t0, s1)];
/** The lowest ground under a piece of the bridge, over the road there, and a bit into it. */
export function down(d: Deck, t0: number, t1: number, half: number, groundAt: GroundAt): number {
  let low = Infinity; for (const t of [t0, (t0 + t1) / 2, t1]) for (const s of [-half, 0, half]) { const p = spot(d, t, s); low = Math.min(low, groundAt(p.x, p.z) - level(d, t)); }
  return low - DEEP;
}

/** What a body down there bumps into: the towers, the legs on the banks, and the ribs where they come down low. Nothing stands in the river. */
export function feet(a: Arch, d: Deck, groundAt: GroundAt): Pt[][] {
  const w = d.half - INSET, all = towers(a).map(([t0, t1]) => box(d, t0 - FOOT, t1 + FOOT, -w - FOOT, w + FOOT));
  const under = (t: number, s: number) => { const p = spot(d, t, s); return level(d, t) - groundAt(p.x, p.z); };
  banks(a, d.length).forEach(({ at, legs, wall }) => {
    for (const t of legs) for (const s of [-1, 1]) all.push(box(d, t - COLUMN / 2, t + COLUMN / 2, s * (w - COLUMN), s * w));
    const end = at[at.length - 1], way = Math.sign(end - wall); let t = wall; while (Math.abs(end - t) > 0.5 && Math.max(under(t, -w), under(t, w)) > 2) t += way * 0.5; // as far as somebody still fits under the road
    if (t !== wall) all.push(box(d, Math.min(wall, t), Math.max(wall, t), -w, w));
  });
  for (const way of [-1, 1]) for (const s of [-1, 1]) {
    const face = a.mid + way * a.half; let t = face; while (Math.abs(t - a.mid) > 1 && inner(a, t) + under(t, s * w) < HEAD) t -= way * 0.25;
    if (t !== face) all.push(box(d, Math.min(t, face), Math.max(t, face), s * (w - RIB), s * w));
  }
  return all;
}
/** What stops a shot: the parapet, the towers, the legs, the columns and the ribs. In short pieces, because the road slopes and a piece does not. */
export function shotStops(a: Arch, d: Deck, groundAt: GroundAt): Solid[] {
  const w = d.half - INSET, all: Solid[] = [], put = (t0: number, t1: number, s0: number, s1: number, y0: number, y1: number) => { const y = level(d, (t0 + t1) / 2); all.push({ points: box(d, t0, t1, s0, s1), y0: y + y0, y1: y + y1 }); };
  const n = Math.ceil(d.length / BAY), high = RAIL - DECK_TOP;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) put((d.length * i) / n, (d.length * (i + 1)) / n, s * (d.half - RAIL_THICK), s * d.half, EDGE, high);
  for (const [t0, t1] of towers(a)) put(t0, t1, -w - OUT, w + OUT, down(d, t0, t1, w, groundAt), -0.4);
  for (const { at, legs, wall } of banks(a, d.length)) {
    const end = at[at.length - 1]; put(Math.min(end, wall), Math.max(end, wall), -w, w, down(d, Math.min(end, wall), Math.max(end, wall), w, groundAt), -0.4);
    for (const t of legs) for (const s of [-1, 1]) put(t - COLUMN / 2, t + COLUMN / 2, s * (w - COLUMN), s * w, down(d, t - COLUMN / 2, t + COLUMN / 2, w, groundAt), LITTLE.crown);
  }
  for (const t of columns(a)) for (const s of [-1, 1]) put(t - COLUMN / 2, t + COLUMN / 2, s * (w - COLUMN), s * w, outer(a, t) - 0.5, LITTLE.crown);
  const ribs = Math.round((a.half * 2) / 1.25);
  for (let i = 0; i < ribs; i++) { const t0 = a.mid - a.half + i * 1.25, t = t0 + 0.625; for (const s of [-1, 1]) put(t0, t0 + 1.25, s * (w - RIB), s * w, inner(a, t), Math.abs(t - a.mid) < SOLID * BAY ? -0.4 : outer(a, t)); }
  return all;
}
/** The same for every bridge: the outlines a body under it bumps into. */
export const legsOf = (b: { arch?: Arch }, d: Deck, groundAt: GroundAt): Pt[][] => (b.arch ? feet(b.arch, d, groundAt) : piers(d, groundAt).map((p) => p.points));
