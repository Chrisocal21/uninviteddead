/**
 * What a wall stands on: the ground along it, the foundation that steps down with the land, and a storey underneath where the land falls away behind a building.
 * Everything here is in a wall's own measure: `x` along it from its left end as seen from outside, heights over the floor. Pure rules, no drawing.
 */
import type { Hole } from './inside';
import { along, type Side } from './plots';
import { BARE } from './seat';

/** The ground by a wall: at one spot, and the highest and lowest between two. */
export type Line = { L: number; at(x: number): number; most(a: number, b: number): number; least(a: number, b: number): number };
export function lineOf(s: Side, floor: number, groundAt: (x: number, z: number) => number): Line {
  const n = Math.max(1, Math.ceil(s.L / 0.4)), hi: number[] = [], lo: number[] = [];
  for (let k = 0; k <= n; k++) { const g = [0.06, 0.4].map((out) => { const p = along(s, (s.L * k) / n, out); return groundAt(p.x, p.z) - floor; }); hi.push(Math.max(...g)); lo.push(Math.min(...g)); }
  const over = (list: number[], a: number, b: number, pick: (...v: number[]) => number) => { const i = Math.min(n, Math.max(0, Math.floor((a / s.L) * n))), j = Math.min(n, Math.max(0, Math.ceil((b / s.L) * n))); return pick(...list.slice(Math.min(i, j), Math.max(i, j) + 1)); };
  return { L: s.L, at: (x) => { const k = Math.min(n, Math.max(0, (x / s.L) * n)), i = Math.min(n - 1, Math.floor(k)); return lo[i] + (lo[i + 1] - lo[i]) * (k - i); }, most: (a, b) => over(hi, a, b, Math.max), least: (a, b) => over(lo, a, b, Math.min) };
}

/** Where the foundation ends and the wall begins when nothing is in its way (m over the floor), and how high one course of it is. */
export const LEDGE = -0.12, COURSE = 0.2;
/** One stretch of foundation: its top, and the lowest ground at its foot. */
export type Course = { x0: number; x1: number; top: number; low: number };
/** A foundation for this ground. On level ground it is one; on a slope it goes down in steps, so that no more than `BARE` of it shows; and where earth stands against the wall it goes up with it. */
export function courses(l: Line): Course[] {
  const { L } = l, low = l.least(0, L), high = l.most(0, L);
  if (high <= LEDGE + 0.02 && low >= LEDGE - BARE) return [{ x0: 0, x1: L, top: LEDGE, low }];
  const out: Course[] = [], topOf = (a: number, b: number) => { const g = l.most(a, b) + 0.12; return LEDGE - Math.floor((LEDGE - g) / COURSE + 1e-6) * COURSE; };
  for (let x0 = 0; x0 < L - 1e-6;) {
    let x1 = Math.min(L, x0 + 0.6); while (x1 < L && x1 - x0 < 6 && l.most(x0, Math.min(L, x1 + 0.4)) - l.least(x0, Math.min(L, x1 + 0.4)) < 0.27) x1 = Math.min(L, x1 + 0.4);
    if (L - x1 < 0.6) x1 = L; const top = topOf(x0, x1), low_ = l.least(x0, x1), was = out[out.length - 1];
    if (was && Math.abs(was.top - top) < 1e-6 && top - Math.min(was.low, low_) < BARE + 0.1) { was.x1 = x1; was.low = Math.min(was.low, low_); } else out.push({ x0, x1, top, low: low_ });
    x0 = x1;
  }
  return out;
}
/** The foundation's top at a spot along the wall. */
export const topAt = (list: Course[], x: number) => (list.find((c) => x >= c.x0 - 1e-6 && x <= c.x1 + 1e-6) ?? list[list.length - 1]).top;

/** Is there air in front of this opening, with room to spare under it? */
export const clears = (l: Line, h: Hole, spare = 0.18) => l.most(h.from - 0.12, h.to + 0.12) < h.y0 - spare;
/** Can a door go here? The ground may be a few steps down, and no higher than the sill. */
export const reaches = (l: Line, h: Hole, down = 1.1) => l.most(h.from - 0.2, h.to + 0.2) - h.y0 < 0.02 && l.least(h.from - 0.2, h.to + 0.2) - h.y0 > -down;

/** The storeys under a building's floor: how many, and how high each is. None while the land falls less than a storey. */
export type Under = { n: number; high: number };
export function underOf(lines: Line[]): Under {
  const drop = -Math.min(...lines.map((l) => l.least(0, l.L))) - 0.15; if (drop < 1.9) return { n: 0, high: 0 };
  const n = Math.max(1, Math.min(4, Math.round(drop / 2.85))); return { n, high: Math.min(3.4, Math.max(2.35, drop / n)) };
}
/** What is in the walls under the floor. `small`: a cellar window up under the ceiling. `wide`: a door a car fits through. */
export type Low = { h: Hole; what: 'window' | 'small' | 'door' | 'wide' };
/** The openings of the storeys underneath in one wall. `door`: a way in goes here, where the ground comes nearest to one of their floors; `wide`: it may be a wide one. */
export function lowIn(l: Line, u: Under, door: boolean, wide: boolean, luck: () => number): Low[] {
  const out: Low[] = [], { L } = l; if (!u.n || L < 2) return out;
  const free = (a: number, b: number) => a > 0.35 && b < L - 0.35 && !out.some(({ h }) => a < h.to + 0.45 && b > h.from - 0.45);
  if (door) {
    let best: Low | null = null, least = Infinity;
    for (let k = 1; k <= u.n; k++) for (const w of wide && L > 5 ? [2.6, 0.95] : [0.95]) for (let x = 0.4 + w / 2; x <= L - 0.4 - w / 2; x += 0.4) {
      const y = -k * u.high, h = { from: x - w / 2, to: x + w / 2, y0: y, y1: y + Math.min(2.1, u.high - 0.3) }; if (!reaches(l, h, w > 2 ? 0.35 : 0.7)) continue;
      const cost = -l.least(h.from, h.to) + y + Math.abs(x - L / 2) * 0.04 - (w > 2 ? 0.5 : 0); if (cost < least) { least = cost; best = { h, what: w > 2 ? 'wide' : 'door' }; }
    }
    if (best) out.push(best);
  }
  const n = Math.max(1, Math.floor((L - 0.4) / 2.9));
  for (let k = 1; k <= u.n; k++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * L) / n, y = -k * u.high, y1 = y + Math.min(2.05, u.high - 0.35), t = luck(), tall: Hole = { from: x - 0.46, to: x + 0.46, y0: y + 0.95, y1 }, small: Hole = { from: x - 0.42, to: x + 0.42, y0: y1 - 0.48, y1 };
    if (t < 0.12 || !free(tall.from, tall.to)) continue; if (clears(l, tall)) out.push({ h: tall, what: 'window' }); else if (clears(l, small, 0.12)) out.push({ h: small, what: 'small' });
  }
  return out;
}
/** Where the holes for air go under a floor: every few metres, where enough of the foundation or of the boards under the floor stands over the ground. The middle of each, and its lower edge. */
export function ventsIn(l: Line, taken: Hole[] = []): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [], n = Math.max(1, Math.round(l.L / 2.8)), y = LEDGE - 0.26; if (l.L < 1.6) return out;
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) * l.L) / n; if (l.most(x - 0.3, x + 0.3) < y - 0.03 && !taken.some((h) => x + 0.35 > h.from && x - 0.35 < h.to && h.y1 > y - 0.1)) out.push({ x, y }); }
  return out;
}
