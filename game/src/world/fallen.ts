/** What a storm brought down and nobody took away: branches in the yards, and here and there one right across a sidewalk. Pure rules, no drawing. Nothing of it is solid. */
import { atLeast, boxOf, sdPolygon, toSegment2 } from '../land/valley/geom';
import type { Pt, Road, Walk } from '../land/valley/types';
import { happened, luck, town, type Years } from './age';
import type { Item } from './clutter';
import { BEGAN } from './places';
import type { Path } from './overgrown';
import { along, street, type Plot } from './plots';

/** `turn`: which way it lies. */
export type Branch = Pt & { size: number; grows: 'branch'; turn: number };
/** To how many yards and sidewalks it happened, how far apart branches lie at least, and how far they keep from the ways and from what stands about (m). */
const YARD = 0.4, WALK = 0.04, APART = 14, CLEAR = { way: 1.9, road: 0.9, thing: 1.3, wall: 1.4 };

export function branchesOf(plots: Plot[], roads: Road[], walks: Walk[], items: Item[], years: Years[], backs: Path[] = [], age_ = town.age): Branch[] {
  const out: Branch[] = [], houses = plots.map((q) => ({ p: q.p, box: boxOf(q.p) })), things = items.filter((i) => i.kind !== 'paper'), two = (v: number) => Math.round(v * 100) / 100; if (!age_) return out;
  const ways: Path[] = [...backs, ...plots.map((q) => { const s = q.sides[q.front]; return { from: along(s, q.door, 0), to: along(s, q.door, 4) }; })];
  const free = (p: Pt, onWalk: boolean) => Math.max(Math.abs(p.x), Math.abs(p.z)) < BEGAN - 30 && (onWalk || street(p, roads).d > CLEAR.road) && ways.every((w) => Math.abs(w.from.x - p.x) > 12 || Math.abs(w.from.z - p.z) > 12 || Math.sqrt(toSegment2(p.x, p.z, w.from, w.to)) > CLEAR.way)
    && houses.every((h) => atLeast(h.box, p.x, p.z) > CLEAR.wall || sdPolygon(p, h.p) > CLEAR.wall) && things.every((t) => Math.abs(t.x - p.x) > 6 || Math.abs(t.z - p.z) > 6 || sdPolygon(p, t.points) > CLEAR.thing) && out.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > APART);
  const put = (p: Pt, turn: number, size: number) => out.push({ x: two(p.x), z: two(p.z), size: two(size), grows: 'branch', turn: two(turn) });
  plots.forEach((q, i) => {
    const { age, fate } = years[i]; if (fate === 'kept' || (q.kind !== 'house' && q.kind !== 'other') || !happened(age, luck(q.p[0].x, q.p[0].z, 'branch'), YARD)) return;
    // in front or beside, where it is seen from the street; the first spot that is free
    for (let k = 0; k < 6; k++) { const s = q.sides[(q.front + [0, 1, 3, 0, 1, 2][k]) % q.sides.length], lot = (about: string) => luck(q.p[0].x + k, q.p[0].z, about), p = along(s, s.L * lot('along'), 2.4 + 3 * lot('out')); if (free(p, false)) { put(p, lot('turn') * Math.PI * 2, 0.7 + 0.6 * lot('size')); break; } }
  });
  for (const w of walks) if (w.sidewalk) for (let k = 6; k < w.points.length - 6; k += 12) {
    const c = w.points[k], a = w.points[k - 1], b = w.points[k + 1]; if (!happened(age_, luck(c.x, c.z, 'branch'), WALK) || !free(c, true) || !plots.some((q) => Math.abs(q.p[0].x - c.x) < 45 && Math.abs(q.p[0].z - c.z) < 45)) continue;
    put(c, Math.atan2(-(b.z - a.z), b.x - a.x) + Math.PI / 2 + 0.7 * (luck(c.x, c.z, 'turn') - 0.5), 0.75 + 0.3 * luck(c.x, c.z, 'size'));
  }
  return out;
}
