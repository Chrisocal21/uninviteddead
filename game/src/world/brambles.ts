/**
 * Where the blackberries took over: up one wall of every house that is grown over, over the fences behind it, and at the back of some of the shops and works. Pure rules, no drawing (`land/plants/forms/bramble.ts` has their shape).
 * They go into the land with everything else that came up by itself (`overgrown.ts`). Nothing of it is solid: you, the dead and the truck go through. They keep off every door, every way out at the back, every window you could climb through and everything you can search.
 */
import { atLeast, boxOf, sdPolygon, toSegment2, type Box } from '../land/valley/geom';
import type { Pt, Road, Walk } from '../land/valley/types';
import { happened, luck, town, type Years } from './age';
import type { Item } from './clutter';
import { BEGAN } from './places';
import type { Path } from './overgrown';
import { along, street, type Plot, type Side } from './plots';

/** `turn`: the wall or the fence it is on runs along its x, and it leans away from it. `shape`: up a wall, or a mound at its foot. */
export type Bramble = Pt & { size: number; grows: 'bramble'; turn: number; shape: 'wall' | 'mound' };
/** How far its middle keeps from a way to a door, the edge of a road, a sidewalk and what stands about (m), at full size. */
const CLEAR = { way: 2.35, road: 1.7, path: 1.5, thing: 1.55 };
/** Where it can happen at all, and to how many after all eighteen years. A fence goes by stretches of `RUN` metres, so it is grown over in one piece and free in the next. */
const FENCE = { green: 0.85, fallen: 0.6, quiet: 0.42, people: 0.2, kept: 0 } as const, RUN = 7, BACK = 0.38;
/** One every so many metres along a wall. As high as this at size 1: the curtain, and the eaves it may reach. */
const STEP = 1.75, HIGH = 2.5, EAVES: [number, number] = [0.8, 1.5];

const two = (v: number) => Math.round(v * 100) / 100;
/** `shut`: the walls nothing may grow up, because you can climb in there, by plot. */
export function bramblesOf(plots: Plot[], roads: Road[], walks: Walk[], items: Item[], years: Years[], backs: Path[] = [], shut: ReadonlySet<number> = new Set(), age_ = town.age): Bramble[] {
  const out: Bramble[] = [], boxed = <T>(o: T, p: Pt[]) => ({ o, p, box: boxOf(p) as Box }), houses = plots.map((q) => boxed(q, q.p)), things = items.filter((i) => i.kind !== 'paper' && i.kind !== 'fence' && i.kind !== 'pole').map((i) => boxed(i, i.points)), paths = walks.filter((w) => !w.solid).map((w) => boxed(w, w.points));
  if (!age_) return out;
  const ways: Path[] = [...backs, ...plots.map((q) => { const s = q.sides[q.front]; return { from: along(s, q.door, 0), to: along(s, q.door, 3.2) }; })], off = (p: Pt, a: Pt, b: Pt) => Math.sqrt(toSegment2(p.x, p.z, a, b));
  const free = (p: Pt, size: number, own?: Plot) => Math.max(Math.abs(p.x), Math.abs(p.z)) < BEGAN - 20 && street(p, roads).d > CLEAR.road * size && ways.every((w) => Math.abs(w.from.x - p.x) > 12 || Math.abs(w.from.z - p.z) > 12 || off(p, w.from, w.to) > CLEAR.way * Math.min(1, 0.45 + 0.55 * size))
    && houses.every((h) => h.o === own || atLeast(h.box, p.x, p.z) > size || sdPolygon(p, h.p) > 0.75 * size) && things.every((t) => atLeast(t.box, p.x, p.z) > CLEAR.thing * size || sdPolygon(p, t.p) > CLEAR.thing * size)
    && paths.every(({ o: w, box }) => { const m = w.half + CLEAR.path * size; return atLeast(box, p.x, p.z) > m || w.points.every((b, k) => !k || off(p, w.points[k - 1], b) > m); });
  const put = (p: Pt, turn: number, size: number, shape: Bramble['shape']) => out.push({ x: two(p.x), z: two(p.z), size: two(size), grows: 'bramble', turn: two(turn), shape });
  /** Up the wall from one of its ends: highest at the corner, then lower and lower. */
  const climb = (q: Plot, s: Side, far: boolean, reach: number, tall: number) => {
    const at = (t: number) => (far ? s.L - t : t), turn = Math.atan2(-s.uz, s.ux), n = Math.max(1, Math.round(reach / STEP)), row: { p: Pt; size: number; shape: Bramble['shape'] }[] = [];
    for (let k = 0; k <= n; k++) {
      const t = 0.75 + k * STEP, lot = luck(along(s, at(t)).x, along(s, at(t)).z, 'bramble'), down = 1 - (0.5 * k) / n; if (t > s.L - 0.6) break;
      const size = (1 + 0.45 * lot) * (0.55 + 0.45 * down), p = along(s, at(t), 0.78 * size); if (!free(p, size, q)) { if (k) break; return false; }
      row.push({ p, size, shape: 'mound' });
      // and out over the yard, as far as it got
      const on = along(s, at(t + 0.7 * lot), 0.78 * size + 1.25 + 0.5 * lot), less = size * (0.62 + 0.25 * lot); if (k < n && free(on, less)) row.push({ p: on, size: less, shape: 'mound' });
      if (k <= n * 0.75) row.push({ p: along(s, at(t), 0.02), size: tall * (1 - (0.5 * k) / n) * (0.92 + 0.16 * lot), shape: 'wall' });
    }
    if (row.length < 2) return false;
    for (const r of row) put(r.p, turn, r.size, r.shape);
    // round the corner too, where that wall has no door near it
    const next = q.sides[(q.sides.indexOf(s) + (far ? 1 : q.sides.length - 1)) % q.sides.length], u = far ? 1.05 : next.L - 1.05, front = q.sides[q.front] === next;
    if (!q.blind.includes(q.sides.indexOf(next)) && next.L > 3.4 && (!front || Math.abs(q.door - u) > 2.9)) {
      const p = along(next, u, 0.8), size = 0.95, way = Math.atan2(-next.uz, next.ux); if (free(p, size, q)) { put(p, way, size, 'mound'); put(along(next, u, 0.02), way, tall * 0.8, 'wall'); }
    }
    return true;
  };
  plots.forEach((q, i) => {
    const { age, fate } = years[i], home = q.kind === 'house' || q.kind === 'other', lot = (about: string) => luck(q.p[0].x, q.p[0].z, about);
    if (shut.has(i) || (home ? fate !== 'green' : fate === 'kept' || !happened(age, lot('back'), BACK))) return;
    const n = q.sides.length, tall = Math.min(EAVES[1], Math.max(EAVES[0], (q.floor + q.storey - q.low - 0.7) / HIGH)), flip = lot('which') < 0.5;
    // beside the front first, where the street sees it; a shop's or a works' at the back
    const round = !home ? [] : flip ? [n - 1, 1] : [1, n - 1], order = [...round, ...Array.from({ length: n - 1 }, (_, k) => k + 1).filter((k) => !round.includes(k)).sort((a, b) => luck(q.p[0].x + a, q.p[0].z, 'side') - luck(q.p[0].x + b, q.p[0].z, 'side'))];
    for (const k of order) {
      const s = q.sides[(q.front + k) % n]; if (q.blind.includes((q.front + k) % n) || s.L < 3.2) continue;
      const reach = Math.min(s.L * 0.72, 3 + 4.5 * lot('reach')), near = k === n - 1; // the corner by the street
      if (climb(q, s, near, reach, tall) || climb(q, s, !near, reach, tall)) break;
    }
  });
  // over the fences, some way at a time
  for (const f of items) {
    if (f.kind !== 'fence') continue;
    let whose = -1, best = 14; houses.forEach((h, i) => { if (atLeast(h.box, f.x, f.z) < best) { const d = sdPolygon(f, h.p); if (d < best) { best = d; whose = i; } } }); if (whose < 0) continue;
    const { age, fate } = years[whose], run = luck(Math.floor(f.x / RUN), Math.floor(f.z / RUN), 'fence'), own = luck(f.x, f.z, 'fence'); if (!happened(age, run, FENCE[fate]) || own < 0.12) continue;
    const size = 0.72 + 0.5 * own, p = { x: f.x, z: f.z }; if (free(p, size * 0.8)) put(p, f.yaw + (own < 0.5 ? Math.PI : 0), size, 'mound');
  }
  return out;
}
