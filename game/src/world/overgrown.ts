/**
 * What the green took back in eighteen years: whose lawn nobody mowed, and where bushes and ferns came up by themselves, in the yards, against the walls and beside the sidewalks. Pure rules, no drawing.
 * The land is made from it (`Layout.overgrown` and `planted`), so it is kept with the land and is the same for everybody. None of it is solid, and all of it follows from place and age (`age.ts`).
 */
import { atLeast, boxOf, sdPolygon, toSegment2, type Box } from '../land/valley/geom';
import type { Layout, Pt, Road, Walk } from '../land/valley/types';
import { happened, luck, town, type Years } from './age';
import type { Item } from './clutter';
import { BEGAN } from './places';
import { along, street, type Plot, type Side } from './plots';

/** A way that stays free: to a door, or out at the back. */
export type Path = { from: Pt; to: Pt };
export type Sprung = Pt & { size: number; grows: 'bush' | 'fern' };
/** Nobody mowed, except at the houses somebody lived in till late. */
export const overgrownOf = (plots: Plot[], years: Years[], age = town.age): Layout['overgrown'] => (age > 0 ? { age, kept: plots.flatMap((q, i) => (years[i].fate === 'kept' ? [q.p] : [])) } : undefined);

/** How far what grows keeps from a way to a door, the edge of a road, a path and what stands about (m). */
const CLEAR = { way: 1.35, road: 0.7, path: 0.75, thing: 0.55, wall: 0.42 };
/** Along a wall one could stand every so many metres. */
const ALONG = 1.9;
/** How many of the places have something after all eighteen years: at a corner of a house, along a wall, out in the yard. `green`: where a house is grown over. */
const SHARE = { corner: 0.42, wall: 0.4, yard: 0.36, walk: 0.13 }, GREEN = { corner: 0.85, wall: 0.6, yard: 0.75 };

const far2 = (p: Pt, a: Pt, b: Pt) => Math.sqrt(toSegment2(p.x, p.z, a, b));
/** `backs`: ways out at the back. */
export function sprungUp(plots: Plot[], roads: Road[], walks: Walk[], items: Item[], years: Years[], backs: Path[] = [], age_ = town.age): Sprung[] {
  const out: Sprung[] = [], boxed = <T>(o: T, p: Pt[]) => ({ o, p, box: boxOf(p) as Box }), houses = plots.map((q) => boxed(q, q.p)), things = items.filter((i) => i.kind !== 'paper').map((i) => boxed(i, i.points)), paths = walks.filter((w) => !w.solid).map((w) => boxed(w, w.points));
  const ways: Path[] = [...backs, ...plots.map((q) => { const s = q.sides[q.front]; return { from: along(s, q.door, 0), to: along(s, q.door, 3.2) }; })];
  /** `path`: how far from the middle of a sidewalk it may come, less its half. */
  const free = (p: Pt, path = CLEAR.path) => Math.max(Math.abs(p.x), Math.abs(p.z)) < BEGAN - 20 && street(p, roads).d > CLEAR.road && ways.every((w) => Math.abs(w.from.x - p.x) > 12 || Math.abs(w.from.z - p.z) > 12 || far2(p, w.from, w.to) > CLEAR.way)
    && houses.every((h) => atLeast(h.box, p.x, p.z) > CLEAR.wall || sdPolygon(p, h.p) > CLEAR.wall - 0.02) && things.every((t) => atLeast(t.box, p.x, p.z) > CLEAR.thing || sdPolygon(p, t.p) > CLEAR.thing)
    && paths.every(({ o: w, box }) => atLeast(box, p.x, p.z) > w.half + path || w.points.every((b, k) => !k || far2(p, w.points[k - 1], b) > w.half + path)) && out.every((o) => Math.abs(o.x - p.x) > 0.8 || Math.abs(o.z - p.z) > 0.8);
  const put = (p: Pt, grows: Sprung['grows'], size: number, path?: number) => { if (free(p, path)) out.push({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, size, grows }); };
  plots.forEach((q, i) => {
    const { age, fate } = years[i]; if (!age || fate === 'kept') return;
    const share = fate === 'green' ? GREEN : SHARE, lot = (p: Pt, about: string) => luck(p.x, p.z, about), closed = (s: Side) => q.blind.includes(q.sides.indexOf(s));
    q.sides.forEach((s, k) => {
      if (closed(s) || s.L < 1.5) return;
      const corner = along(s, 0.25, 0.75); if (happened(age, lot(corner, 'corner'), share.corner)) put(corner, 'bush', 0.4 + 0.42 * lot(corner, 'size'));
      for (let t = 1.3; t < s.L - 0.8; t += ALONG) { const p = along(s, t + 0.9 * (lot(along(s, t), 'along') - 0.5), 0.5 + 0.25 * lot(along(s, t), 'out')); if (happened(age, lot(p, 'wall'), share.wall * (k === q.front ? 0.6 : 1))) put(p, 'fern', 0.75 + 0.5 * lot(p, 'size')); }
      if (q.kind !== 'house' && q.kind !== 'other') return;
      for (let t = 1; t < s.L + 3; t += 4.2) { const p = along(s, t + 3 * (lot(along(s, t), 'yard x') - 0.5), 2.6 + 5.5 * lot(along(s, t), 'yard z')); if (happened(age, lot(p, 'yard'), share.yard)) put(p, 'bush', 0.35 + 0.6 * lot(p, 'size') ** 1.5); }
    });
  });
  // small ones at the back of the sidewalks, where the wind brought a seed
  if (age_) for (const w of walks) if (w.sidewalk && w.curbSide) for (let k = 2; k < w.points.length - 2; k++) {
    const a = w.points[k - 1], b = w.points[k + 1], c = w.points[k], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, off = -w.curbSide * (w.half + 0.15 + 0.3 * luck(c.x, c.z, 'back')), p = { x: c.x - ((b.z - a.z) / L) * off, z: c.z + ((b.x - a.x) / L) * off };
    if (happened(age_, luck(p.x, p.z, 'walk'), SHARE.walk)) put(p, luck(p.x, p.z, 'kind') < 0.45 ? 'bush' : 'fern', luck(p.x, p.z, 'kind') < 0.45 ? 0.22 + 0.25 * luck(p.x, p.z, 'size') : 0.6 + 0.4 * luck(p.x, p.z, 'size'), 0);
  }
  return out;
}
