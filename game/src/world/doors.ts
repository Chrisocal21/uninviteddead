/** The outside doors of the buildings you can go into. Shut, a door is a piece of wall. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';
import { THICK, type Hole, type Inside } from './inside';

export type Door = {
  /** Named by where it is, so a save still fits when more buildings open. */ key: string; s: Inside; hole: Hole;
  /** The outer face of its wall by depth, and which way is out from it. */ d: number; out: -1 | 1;
  /** Which side of the opening it hangs on. Wide ones have a leaf on both. */ hinge: 'from' | 'to' | 'both'; open: boolean; /** The dead broke it down. */ broken?: boolean;
};
type Person = Pt & { y: number };
/** How far off you can reach one, how thick it is, and how wide one leaf can be (m). */
export const REACH = 2, LEAF = 0.06, WIDEST = 1.5;
/** How far to the side of a doorway counts as standing before it. */
const BEFORE = 0.9;
const band = ({ d, out }: Door): [number, number] => (out < 0 ? [d, d + THICK] : [d - THICK, d]);
/** A box in the building's own frame. */
type Box = { x0: number; x1: number; d0: number; d1: number };
const across = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.d1, b.d1) - Math.max(a.d0, b.d0));

/** Where the open leaves stand: square to the wall, into the room. */
export function leaves(o: Door): Box[] {
  const { from, to } = o.hole, wide = (to - from) / (o.hinge === 'both' ? 2 : 1), [a, b] = band(o), [d0, d1] = o.out < 0 ? [b, b + wide] : [a - wide, a];
  const at = (side: 'from' | 'to'): Box => (side === 'from' ? { x0: from, x1: from + LEAF, d0, d1 } : { x0: to - LEAF, x1: to, d0, d1 });
  return o.hinge === 'both' ? [at('from'), at('to')] : [at(o.hinge)];
}
/** Front doors stand open in a new game and back doors are shut. `kept`: how you left them. */
export function doorsOf(insides: Inside[], kept: Record<string, boolean> = {}): Door[] {
  return insides.flatMap((s) => s.doors.map(({ d, out, hole }, i): Door => {
    const p = s.at((hole.from + hole.to) / 2, d), key = `${p.x.toFixed(1)},${p.z.toFixed(1)}`, o: Door = { key, s, hole, d, out, hinge: 'both', open: kept[key] ?? i === 0 };
    if (hole.to - hole.from > WIDEST) return o;
    // on the side where it swings into the least
    const hits = (hinge: 'from' | 'to') => { const [l] = leaves({ ...o, hinge }); return s.blocks.reduce((n, b) => n + across(l, b), 0); };
    return { ...o, hinge: hits('to') < hits('from') ? 'to' : 'from' };
  }));
}
/** A shut one, as an outline to bump into and as a solid to look and shoot at. */
export const slabOf = ({ s, hole, ...o }: Door) => { const [d0, d1] = band({ s, hole, ...o }); return { points: [s.at(hole.from, d0), s.at(hole.to, d0), s.at(hole.to, d1), s.at(hole.from, d1)], y0: s.floor + hole.y0, y1: s.floor + hole.y1, wood: true }; };

/** The door you are looking at from near enough: the shut door itself, or the leaf of an open one. */
export function doorBy(all: Door[], eye: Person, look: { x: number; y: number; z: number }): Door | null {
  let best: Door | null = null, least = REACH;
  for (const o of all) {
    if (o.broken) continue;
    const { s } = o; if (Math.abs(eye.y - s.floor - 1.2) > 1.6) continue;
    const p = s.into(eye.x, eye.z); if (p.x < o.hole.from - 3 || p.x > o.hole.to + 3 || Math.abs(p.d - o.d) > 4) continue;
    const q = s.into(eye.x + look.x, eye.z + look.z), v = { x: q.x - p.x, d: q.d - p.d }, [d0, d1] = band(o), G = 0.12;
    const boxes = o.open ? leaves(o).map((l) => ({ x0: l.x0 - G, x1: l.x1 + G, d0: l.d0 - G, d1: l.d1 + G })) : [{ x0: o.hole.from, x1: o.hole.to, d0, d1 }];
    for (const b of boxes) {
      let t0 = 0, t1 = least;
      for (const [a, w, lo, hi] of [[p.x, v.x, b.x0, b.x1], [p.d, v.d, b.d0, b.d1], [eye.y - s.floor, look.y, 0, o.hole.y1]]) {
        if (Math.abs(w) < 1e-9) { if (a < lo || a > hi) t1 = -1; continue; }
        const m = (lo - a) / w, n = (hi - a) / w; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n));
      }
      if (t1 >= t0 && t0 < least) { least = t0; best = o; }
    }
  }
  return best;
}
/** The open door you look out or in through, from a step or two away: you can shut it without looking for the leaf first. */
export function throughBy(all: Door[], eye: Person, look: { x: number; y: number; z: number }): Door | null {
  return all.find((o) => {
    if (o.broken || !o.open || Math.abs(eye.y - o.s.floor - 1.2) > 1.6) return false;
    const p = o.s.into(eye.x, eye.z), q = o.s.into(eye.x + look.x, eye.z + look.z), [d0, d1] = band(o), off = (d0 + d1) / 2 - p.d, t = off / (q.d - p.d);
    if (Math.abs(off) < 0.45 || Math.abs(off) > 2.4 || !(t > 0 && t < 3)) return false;
    const x = p.x + (q.x - p.x) * t, y = eye.y - o.s.floor + look.y * t; return x > o.hole.from && x < o.hole.to && y > 0 && y < o.hole.y1;
  }) ?? null;
}
/** Is somebody standing in the doorway? */
export const inDoorway = (o: Door, p: Person, r = 0.32) => { const { x, d } = o.s.into(p.x, p.z), [d0, d1] = band(o); return Math.abs(p.y - o.s.floor) < 1.5 && x > o.hole.from - r && x < o.hole.to + r && d > d0 - r && d < d1 + r; };
/** How far out from the middle of the doorway somebody is: above 0 outdoors, below 0 indoors. */
export const outOf = (o: Door, p: Pt) => { const [d0, d1] = band(o); return (o.s.into(p.x, p.z).d - (d0 + d1) / 2) * o.out; };
/** Where to stand before a door, on the side `p` is on. */
export const before = (o: Door, p: Pt) => { const [d0, d1] = band(o); return o.s.at((o.hole.from + o.hole.to) / 2, (d0 + d1) / 2 + o.out * (outOf(o, p) < 0 ? -BEFORE : BEFORE)); };
/** The shut door to go through on the way from one spot to another, if there is one near with a way to it. */
export function between(all: Door[], from: Pt, to: Pt, clear: (at: Pt) => boolean, far = 16): Door | null {
  let best: Door | null = null, least = Infinity;
  for (const o of all) {
    if (o.open || outOf(o, from) < 0 === outOf(o, to) < 0) continue;
    const at = before(o, from), a = Math.hypot(at.x - from.x, at.z - from.z), L = a + Math.hypot(at.x - to.x, at.z - to.z);
    if (a < far && L < least && clear(at)) { least = L; best = o; }
  }
  return best;
}
