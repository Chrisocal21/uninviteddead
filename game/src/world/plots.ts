/** What stands on each building outline: which way it faces, where its door is, how tall it is, and the paving round it. Pure rules, no drawing. */
import { mulberry32 } from '../land/util/rng';
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Road, Walk } from '../land/valley/types';
import type { Building } from './traced';

/** One wall, from `a` along (ux, uz). Outside is the way (-uz, ux). */
export type Side = { a: Pt; c: Pt; L: number; ux: number; uz: number };
export type Plot = {
  kind: string; p: Pt[]; sides: Side[]; size: number; seed: number;
  /** Which side faces the street, and how far along it the middle of the door is. */
  front: number; door: number;
  floor: number; storey: number; floors: number; /** Top of the walls. */ top: number; low: number;
  roof: 'gable' | 'hip' | 'flat';
};

const area = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2;
/** Round the outline the way `Side` wants it. */
export const wound = (p: Pt[]) => (area(p) < 0 ? p : [...p].reverse());
export const sidesOf = (p: Pt[]): Side[] => p.map((a, i) => { const c = p[(i + 1) % p.length], L = Math.hypot(c.x - a.x, c.z - a.z) || 1e-6; return { a, c, L, ux: (c.x - a.x) / L, uz: (c.z - a.z) / L }; });
/** A spot `t` metres along a wall and `out` metres off it. */
export const along = (s: Side, t: number, out = 0): Pt => ({ x: s.a.x + s.ux * t - s.uz * out, z: s.a.z + s.uz * t + s.ux * out });

const nearest = (x: number, z: number, a: Pt, b: Pt) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return { x: a.x + dx * t, z: a.z + dz * t };
};
/** The nearest road's edge: how far, and the spot on it. */
export function street(p: Pt, roads: Road[]) {
  let best = { d: Infinity, at: p, road: roads[0] };
  for (const road of roads) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1], b = road.points[i];
    if (Math.min(a.x, b.x) - p.x > 60 || p.x - Math.max(a.x, b.x) > 60 || Math.min(a.z, b.z) - p.z > 60 || p.z - Math.max(a.z, b.z) > 60) continue;
    const at = nearest(p.x, p.z, a, b), d = Math.hypot(at.x - p.x, at.z - p.z) - road.half;
    if (d < best.d) best = { d, at, road };
  }
  return best;
}
const near = (list: Pt[][], p: Pt, m: number) => list.filter((o) => o.some((q) => Math.abs(q.x - p.x) < m && Math.abs(q.z - p.z) < m));

/** `i`: its number, which decides everything about it that is left to luck. */
export function plotOf(b: Omit<Building, 'id'>, i: number, roads: Road[], others: Pt[][]): Plot {
  const p = wound(b.points), sides = sidesOf(p), seed = 7001 + i * 97, rng = mulberry32(seed), size = Math.abs(area(p)), round = near(others, p[0], 90);
  let front = 0, best = Infinity;
  sides.forEach((s, k) => {
    if (s.L < 2.4) return;
    const step = along(s, s.L / 2, 1.4), { d, road } = street(step, roads);
    const score = d + (road?.kind === 'gravel' ? 9 : 0) - Math.min(s.L, 14) * 0.35 + (round.some((o) => sdPolygon(step, o) < 0.3) ? 60 : 0);
    if (score < best) { best = score; front = k; }
  });
  if (b.front) { let d = Infinity; sides.forEach((s, k) => { const m = along(s, s.L / 2), far = Math.hypot(m.x - b.front!.x, m.z - b.front!.z); if (s.L >= 1.6 && far < d) { d = far; front = k; } }); } // the wall Chris chose
  const house = b.kind === 'house', shop = b.kind === 'shop', storey = house ? 2.75 : 3.6;
  const luck = house ? (rng() < 0.35 && size > 70 && size < 260 ? 2 : 1) : shop && size < 700 && rng() < 0.5 ? 2 : 1;
  const floors = b.floors ?? luck;
  const floor = b.high + (house ? 0.25 : 0.15), L = sides[front].L;
  return {
    kind: b.kind, p, sides, size, seed, front, door: house && L > 5 ? L * (0.36 + 0.28 * rng()) : L / 2,
    floor, storey, floors, top: floor + storey * floors, low: b.low - 0.6,
    roof: b.roof && (b.roof !== 'gable' || p.length === 4) ? b.roof : p.length === 4 && (house || size < 160) ? 'gable' : house ? 'hip' : 'flat',
  };
}

/** How wide a sidewalk is, and how far a building may be from it for the street to have one (m). */
export const SIDEWALK = 1.8, REACH = 22;
/** Sidewalks along the streets that have buildings, paving round shops and from their fronts to the street, and a path from each door to its street. */
export function paving(plots: Plot[], roads: Road[]): Walk[] {
  const out: Walk[] = [], outlines = plots.map((q) => q.p);
  for (const r of roads) if (r.kind === 'paved' && r.paint !== 2) for (const k of [-1, 1]) {
    // spots every 2 m or so along this side of the street
    const spots: Pt[] = [];
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1], b = r.points[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, n = Math.max(1, Math.round(L / 2)), off = (r.half + SIDEWALK / 2 - 0.05) * k;
      for (let j = i === 1 ? 0 : 1; j <= n; j++) spots.push({ x: a.x + ((b.x - a.x) * j) / n - ((b.z - a.z) / L) * off, z: a.z + ((b.z - a.z) * j) / n + ((b.x - a.x) / L) * off });
    }
    const wanted = spots.map((p) => near(outlines, p, REACH + 40).some((o) => sdPolygon(p, o) < REACH));
    for (let i = 0; i < wanted.length;) { // no gaps under 16 m, no scraps under 8 m
      let j = i; while (j < wanted.length && wanted[j] === wanted[i]) j++;
      if (!wanted[i] && i > 0 && j < wanted.length && j - i < 8) wanted.fill(true, i, j);
      i = j;
    }
    for (let i = 0; i < wanted.length;) {
      let j = i; while (j < wanted.length && wanted[j] === wanted[i]) j++;
      if (wanted[i] && j - i >= 4) out.push({ half: SIDEWALK / 2, points: spots.slice(i, j) });
      i = j;
    }
  }
  plots.forEach((q, i) => {
    if (q.kind !== 'house' && q.kind !== 'other') out.push({ half: 1.4, points: q.p, solid: true });
    const from = along(q.sides[q.front], q.door, 0.2), first = along(q.sides[q.front], q.door, 1.2), { d, at } = street(first, roads);
    if (d > 26 || d < 0) return;
    const n = Math.ceil(d / 0.8), blocked = Array.from({ length: n }, (_, k) => ({ x: first.x + ((at.x - first.x) * k) / n, z: first.z + ((at.z - first.z) * k) / n }))
      .some((p) => outlines.some((o, k) => (k !== i || Math.hypot(p.x - from.x, p.z - from.z) > 2) && Math.abs(o[0].x - p.x) < 90 && Math.abs(o[0].z - p.z) < 90 && sdPolygon(p, o) < 0.3));
    if (!blocked && q.kind !== 'house' && q.kind !== 'other' && d < 20) { // a forecourt as wide as the front
      const s = q.sides[q.front], w = Math.min(s.L / 2, 14), reach = d + 1.2, quad = [along(s, q.door - w), along(s, q.door + w), along(s, q.door + w, reach), along(s, q.door - w, reach)];
      if (!outlines.some((o, k) => k !== i && o.some((p) => sdPolygon(p, quad) < 0.5))) out.push({ half: 0.1, points: quad, solid: true });
    }
    if (!blocked) out.push({ half: q.kind === 'house' ? 0.55 : 0.9, points: [from, first, at] });
  });
  return out;
}

/** An outline moved out (or in, below 0) by `d`, or null if it folds over itself. */
export function grown(p: Pt[], d: number): Pt[] | null {
  const s = sidesOf(p), n = p.length;
  const q = s.map((v, i) => {
    const u = s[(i + n - 1) % n], turn = u.ux * v.uz - u.uz * v.ux;
    const a = along(u, 0, d), b = along(v, 0, d);
    if (Math.abs(turn) < 0.05) return b;
    const t = ((b.x - a.x) * v.uz - (b.z - a.z) * v.ux) / turn; // where the two moved walls cross
    return { x: a.x + u.ux * t, z: a.z + u.uz * t };
  });
  return sidesOf(q).every((v, i) => v.ux * s[i].ux + v.uz * s[i].uz > 0.5 && v.L > 0.05) ? q : null;
}
