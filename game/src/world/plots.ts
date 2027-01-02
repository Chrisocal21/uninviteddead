/** What stands on each building outline: which way it faces, where its door is, how tall it is, and the paving round it. Pure rules, no drawing. */
import { mulberry32 } from '../land/util/rng';
import { atLeast, boxOf, sdPolygon, type Box } from '../land/valley/geom';
import { alongRoad } from '../land/valley/generate/places';
import type { Pt, Road, Walk } from '../land/valley/types';
import type { Home } from './homes';
import type { Own } from './own';
import type { Building } from './traced';

/** One wall, from `a` along (ux, uz). Outside is the way (-uz, ux). */
export type Side = { a: Pt; c: Pt; L: number; ux: number; uz: number };
export type Plot = {
  kind: string; p: Pt[]; sides: Side[]; size: number; seed: number;
  /** Which side faces the street, and how far along it the middle of the door is. */
  front: number; door: number;
  /** The sides another building stands against: no window, door or lamp goes there. */
  blind: number[];
  floor: number; storey: number; floors: number; /** Top of the walls. */ top: number; low: number; /** Its height is the real one, not a guess. */ measured: boolean;
  roof: 'gable' | 'hip' | 'flat';
  /** Drawn after the real one, and not from the usual parts (`own.ts`). */
  own?: Own;
  /** Put together from boxes, as it really is (`homes.ts`). */
  home?: Home;
  /** Observed roof peak in world metres, when the LiDAR had enough clean returns. */
  roofPeak?: number;
};

/** How high a front door may be over the ground in front of it (m): steps go no further down. A house with its front over a cliff has no door there, and its wall is closed. */
export const HIGHEST = 5.9;
export const doorless = (q: Plot, groundAt: (x: number, z: number) => number) => { const p = along(q.sides[q.front], q.door, 0.6); return (q.kind === 'house' || q.kind === 'other') && q.floor - groundAt(p.x, p.z) > HIGHEST; };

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
/** A line in stretches of some points each, with a box round every one: most of them are nowhere near. Kept, since the same roads are asked about thousands of times while the game loads. */
const STRETCH = 12, stretches = new WeakMap<readonly Pt[], { n: number; all: (Box & { from: number; to: number })[] }>();
const stretchesOf = (p: readonly Pt[]) => {
  let made = stretches.get(p);
  if (!made || made.n !== p.length) { made = { n: p.length, all: [] }; for (let i = 1; i < p.length; i += STRETCH) { const to = Math.min(p.length, i + STRETCH); made.all.push({ ...boxOf(p.slice(i - 1, to)), from: i, to }); } stretches.set(p, made); }
  return made.all;
};
/** Distance to the nearest road edge and its corresponding point on the centreline. */
export function street(p: Pt, roads: Road[]) {
  let best = { d: Infinity, at: p, road: roads[0] };
  for (const road of roads) for (const s of stretchesOf(road.points)) {
    const least = atLeast(s, p.x, p.z); if (least > 60 || least - road.half > best.d) continue;
    for (let i = s.from; i < s.to; i++) {
      const a = road.points[i - 1], b = road.points[i];
      if (Math.min(a.x, b.x) - p.x > 60 || p.x - Math.max(a.x, b.x) > 60 || Math.min(a.z, b.z) - p.z > 60 || p.z - Math.max(a.z, b.z) > 60) continue;
      const at = nearest(p.x, p.z, a, b), d = Math.hypot(at.x - p.x, at.z - p.z) - road.half;
      if (d < best.d) best = { d, at, road };
    }
  }
  return best;
}
const boxes = new WeakMap<Pt[], Box>(), boxFor = (o: Pt[]) => { let b = boxes.get(o); if (!b) boxes.set(o, (b = boxOf(o))); return b; };
/** Those with a corner within `m`. `reach`: only the ones that can be this close themselves. */
const near = (list: Pt[][], p: Pt, m: number, reach = m) => list.filter((o) => atLeast(boxFor(o), p.x, p.z) < Math.min(m, reach) && o.some((q) => Math.abs(q.x - p.x) < m && Math.abs(q.z - p.z) < m));
/** Does one of these outlines stand against this wall, anywhere along it? */
export function against(s: Side, others: Pt[][]): boolean {
  const n = Math.max(2, Math.ceil(s.L / 1.5)), spots = Array.from({ length: n + 1 }, (_, k) => along(s, s.L * (0.15 + (0.7 * k) / n), 0.8));
  return others.some((o) => spots.some((p) => sdPolygon(p, o) < 0));
}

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
  const floor = b.high + (house ? 0.25 : 0.15), L = sides[front].L, tall = b.top === undefined ? storey : (b.top - floor) / floors;
  return {
    kind: b.kind, p, sides, size, seed, front, blind: sides.flatMap((s, k) => (against(s, round) ? [k] : [])), door: house && L > 5 ? L * (0.36 + 0.28 * rng()) : L / 2,
    floor, storey: tall, floors, top: floor + tall * floors, low: b.low - 0.6, measured: b.top !== undefined, ...(b.ridge === undefined ? {} : { roofPeak: b.ridge }),
    roof: b.roof && (b.roof !== 'gable' || p.length === 4) ? b.roof : p.length === 4 && (house || size < 160) ? 'gable' : house ? 'hip' : 'flat',
  };
}

/** How wide a sidewalk is, and how far a building may be from it for the street to have one (m). */
export const SIDEWALK = 1.8, REACH = 22;
export function roadEdge(from: Pt, { d, at, road }: ReturnType<typeof street>, extra = 0): Pt {
  const t = Math.max(0, Math.min(1, (road.half + extra) / (d + road.half)));
  return { x: at.x + (from.x - at.x) * t, z: at.z + (from.z - at.z) * t };
}
/** How far apart two sidewalks may end at a street corner and still be one (m). */
const CORNER = 11;
/** Where two streets meet, the sidewalk of one runs round the corner into the other's, with its curb. Joins them in place. */
export function roundCorners(walks: Walk[], roads: Road[], outlines: Pt[][]): void {
  type End = { w: Walk; last: boolean; p: Pt; ux: number; uz: number };
  const endsOf = (w: Walk): End[] => [false, true].map((last) => { const n = w.points.length, p = w.points[last ? n - 1 : 0], a = w.points[last ? Math.max(0, n - 3) : Math.min(n - 1, 2)], L = Math.hypot(p.x - a.x, p.z - a.z) || 1; return { w, last, p, ux: (p.x - a.x) / L, uz: (p.z - a.z) / L }; });
  /** The way round from one end to the other, or null: something is in the way, or they do not turn towards each other. */
  const round = (a: End, b: End): Pt[] | null => {
    const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, far = Math.hypot(dx, dz); if (far > CORNER || far < 0.3) return null;
    const cross = a.ux * b.uz - a.uz * b.ux; let via = { x: (a.p.x + b.p.x) / 2, z: (a.p.z + b.p.z) / 2 };
    if (Math.abs(cross) > 0.2) { // where the two would meet, if each went straight on
      const s = (dx * b.uz - dz * b.ux) / cross, t = (dx * a.uz - dz * a.ux) / cross; if (s < -0.6 || t < -0.6 || s > CORNER || t > CORNER) return null;
      via = { x: a.p.x + a.ux * s, z: a.p.z + a.uz * s };
    } else if (a.ux * b.ux + a.uz * b.uz > 0 || (a.ux * dx + a.uz * dz) / far < 0.9) return null; // side by side, and not one after the other
    const n = Math.max(3, Math.ceil(far / 0.7)), way = Array.from({ length: n - 1 }, (_, k) => { const t = (k + 1) / n, u = 1 - t; return { x: a.p.x * u * u + via.x * 2 * u * t + b.p.x * t * t, z: a.p.z * u * u + via.z * 2 * u * t + b.p.z * t * t }; });
    return way.some((p) => street(p, roads).d < SIDEWALK / 2 - 0.12 || near(outlines, p, 42, SIDEWALK / 2).some((o) => sdPolygon(p, o) < SIDEWALK / 2 - 0.1)) ? null : way;
  };
  for (let again = true; again;) {
    again = false; const ends = walks.filter((w) => w.sidewalk).flatMap(endsOf); let best: { a: End; b: End; way: Pt[]; far: number } | null = null;
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const a = ends[i], b = ends[j]; if (a.w === b.w || Math.abs(a.p.x - b.p.x) > CORNER || Math.abs(a.p.z - b.p.z) > CORNER) continue;
      const far = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z); if (far > (best?.far ?? CORNER)) continue;
      if ((a.last ? 1 : -1) * a.w.curbSide! !== (b.last ? -1 : 1) * b.w.curbSide!) continue; // the curb stays on the street's side
      const way = round(a, b); if (way) best = { a, b, way, far };
    }
    if (!best) break;
    const { a, b, way } = best, side = (a.last ? 1 : -1) * a.w.curbSide! * (SIDEWALK / 2), outer = (p: Pt, ux: number, uz: number): Pt => ({ x: p.x - uz * side, z: p.z + ux * side });
    const arc = [a.p, ...way, b.p], rim = arc.map((p, i) => { const u = arc[Math.max(0, i - 1)], v = arc[Math.min(arc.length - 1, i + 1)], L = Math.hypot(v.x - u.x, v.z - u.z) || 1; return i === 0 ? outer(p, a.ux, a.uz) : i === arc.length - 1 ? outer(p, -b.ux, -b.uz) : outer(p, (v.x - u.x) / L, (v.z - u.z) / L); });
    const cross = a.ux * b.uz - a.uz * b.ux, [p, q] = [rim[0], rim[rim.length - 1]], s = Math.abs(cross) > 0.2 ? ((q.x - p.x) * b.uz - (q.z - p.z) * b.ux) / cross : 0;
    // out over the streets as well: the tip alone is finer than the map it is painted on
    const tip = { x: p.x + a.ux * s, z: p.z + a.uz * s }, ox = tip.x - (p.x + q.x) / 2, oz = tip.z - (p.z + q.z) / 2, far = (2.5 / (Math.hypot(ox, oz) || 1)), out = (v: Pt): Pt => ({ x: v.x + ox * far, z: v.z + oz * far });
    const tar = s > 0 ? [[...rim, out(q), out(tip), out(p)]] : [], from = a.last ? a.w.points : [...a.w.points].reverse(), to = b.last ? [...b.w.points].reverse() : b.w.points;
    a.w.tar = [...(a.w.tar ?? []), ...(b.w.tar ?? []), ...tar]; a.w.points = [...from, ...way, ...to]; a.w.curbSide = ((a.last ? 1 : -1) * a.w.curbSide!) as 1 | -1; walks.splice(walks.indexOf(b.w), 1); again = true;
  }
}
/** Sidewalks along the streets that have buildings, paving round shops and from their fronts to the street, and a path from each door to its street. */
export function paving(plots: Plot[], roads: Road[]): Walk[] {
  const out: Walk[] = [], outlines = plots.map((q) => q.p);
  for (const r of roads) if (r.kind === 'paved' && r.paint !== 2) for (const k of [-1, 1] as const) {
    const line = alongRoad(r, 1.8);
    const spots = line.map((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      const dx = b.x - a.x, dz = b.z - a.z, off = (r.half + SIDEWALK / 2) * k / (Math.hypot(dx, dz) || 1);
      return { x: p.x - dz * off, z: p.z + dx * off };
    });
    const wanted = spots.map((p) => near(outlines, p, REACH + 40, REACH).some((o) => sdPolygon(p, o) < REACH));
    for (let i = 0; i < wanted.length;) { // no gaps under 16 m, no scraps under 8 m
      let j = i; while (j < wanted.length && wanted[j] === wanted[i]) j++;
      if (!wanted[i] && i > 0 && j < wanted.length && j - i < 8) wanted.fill(true, i, j);
      i = j;
    }
    const otherRoads = roads.filter((o) => o !== r);
    spots.forEach((p, i) => {
      if (wanted[i] && (street(p, otherRoads).d < SIDEWALK / 2 + 0.25 ||
        near(outlines, p, 42, SIDEWALK / 2).some((o) => sdPolygon(p, o) < SIDEWALK / 2))) wanted[i] = false;
    });
    for (let i = 0; i < wanted.length;) {
      let j = i; while (j < wanted.length && wanted[j] === wanted[i]) j++;
      if (wanted[i] && j - i >= 3) out.push({ half: SIDEWALK / 2, points: spots.slice(i, j), sidewalk: true, curbSide: k === -1 ? 1 : -1 });
      i = j;
    }
  }
  roundCorners(out, roads, outlines);
  plots.forEach((q, i) => {
    if (q.kind !== 'house' && q.kind !== 'other') out.push({ half: 1.4, points: q.p, solid: true });
    const from = along(q.sides[q.front], q.door, 0.25), first = along(q.sides[q.front], q.door, 1.2);
    const isShop = q.kind === 'shop' || q.kind === 'public' || q.kind === 'works';
    const half = isShop ? 1.15 : 0.65;
    const targets = roads.map((r) => street(first, [r]))
      .filter(({ d }) => d >= 0 && d <= (isShop ? 42 : 32))
      .sort((a, b) => a.d + (a.road.paint === 2 ? 12 : 0) - b.d - (b.road.paint === 2 ? 12 : 0));
    for (const target of targets) {
      const to = roadEdge(first, target, target.road.paint === 2 ? 1 : 0.35);
      const front = q.sides[q.front];
      if ((to.z - from.z) * front.ux - (to.x - from.x) * front.uz <= 0) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.65));
      const close = near(outlines, from, 85);
      const samples = Array.from({ length: n + 1 }, (_, k) => ({ x: from.x + (to.x - from.x) * k / n, z: from.z + (to.z - from.z) * k / n }));
      if (samples.some((p, k) => close.some((o) => (o !== outlines[i] || k > 2) && atLeast(boxFor(o), p.x, p.z) < half && sdPolygon(p, o) < half))) continue;
      if (samples.some((p) => street(p, roads).d < -0.2)) continue;
      out.push({ half, points: [from, to], doorstep: q.floor - 0.15 });
      break;
    }
  });
  return out;
}

/** An outline moved out (or in, below 0) by `by`, the same on every side or one for each, or null if it folds over itself. */
export function grown(p: Pt[], by: number | number[]): Pt[] | null {
  const s = sidesOf(p), n = p.length, far = (i: number) => (typeof by === 'number' ? by : by[i]);
  const q = s.map((v, i) => {
    const u = s[(i + n - 1) % n], turn = u.ux * v.uz - u.uz * v.ux;
    const d = far(i), a = along(u, 0, far((i + n - 1) % n)), b = along(v, 0, d);
    if (Math.abs(turn) < 0.05) return b;
    const t = ((b.x - a.x) * v.uz - (b.z - a.z) * v.ux) / turn; // where the two moved walls cross
    return { x: a.x + u.ux * t, z: a.z + u.uz * t };
  });
  return sidesOf(q).every((v, i) => v.ux * s[i].ux + v.uz * s[i].uz > 0.5 && v.L > 0.05) ? q : null;
}
