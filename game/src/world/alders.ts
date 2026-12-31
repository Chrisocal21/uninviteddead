/**
 * Young alders where nobody mowed: thin gray stems, three to seven metres high, in small groups in the yards. One has come up through a porch, and one through a car that was left standing. Pure rules, no drawing.
 * Not in the game yet: only with `?alders=1` in the copy we work on, until it is decided. They are trees like all the others, so a trunk stops you, and you can cut it down.
 */
import { atLeast, boxOf, sdPolygon, toSegment2 } from '../land/valley/geom';
import type { Pt, Road, Walk } from '../land/valley/types';
import { happened, luck, town, type Years } from './age';
import { isCar, type Item } from './clutter';
import type { Path } from './overgrown';
import { along, street, type Plot } from './plots';

/** `tall`: metres. */
export type Alder = Pt & { grows: 'alder'; tall: number };
/** Which yards, how many in a group, and how far a stem keeps from the ways, the streets, the walls and what stands about, and from the next (m). */
const YARDS = { kept: 0, quiet: 0.3, green: 1, fallen: 0.25, people: 0 } as const, GROUP = [3, 6] as const, CLEAR = { way: 1.8, road: 1.3, wall: 1.1, thing: 0.9, path: 0.7 }, APART = 0.9;

export function aldersOf(plots: Plot[], roads: Road[], walks: Walk[], items: Item[], years: Years[], backs: Path[] = [], shut: ReadonlySet<number> = new Set(), age_ = town.age): Alder[] {
  const out: Alder[] = [], houses = plots.map((q) => ({ p: q.p, box: boxOf(q.p) })), things = items.filter((i) => i.kind !== 'paper'), two = (v: number) => Math.round(v * 100) / 100; if (!age_) return out;
  const paths = walks.filter((w) => !w.solid).map((w) => ({ w, box: boxOf(w.points) })), ways: Path[] = [...backs, ...plots.map((q) => { const s = q.sides[q.front]; return { from: along(s, q.door, 0), to: along(s, q.door, 5) }; })], off = (p: Pt, a: Pt, b: Pt) => Math.sqrt(toSegment2(p.x, p.z, a, b));
  const clear = (p: Pt) => ways.every((w) => Math.abs(w.from.x - p.x) > 14 || Math.abs(w.from.z - p.z) > 14 || off(p, w.from, w.to) > CLEAR.way) && paths.every(({ w, box }) => atLeast(box, p.x, p.z) > w.half + CLEAR.path || w.points.every((b, k) => !k || off(p, w.points[k - 1], b) > w.half + CLEAR.path)) && out.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > APART);
  const free = (p: Pt) => Math.max(Math.abs(p.x), Math.abs(p.z)) < 770 && street(p, roads).d > CLEAR.road && clear(p) && houses.every((h) => atLeast(h.box, p.x, p.z) > CLEAR.wall || sdPolygon(p, h.p) > CLEAR.wall) && things.every((t) => Math.abs(t.x - p.x) > 6 || Math.abs(t.z - p.z) > 6 || sdPolygon(p, t.points) > CLEAR.thing);
  const put = (p: Pt, tall: number) => out.push({ x: two(p.x), z: two(p.z), grows: 'alder', tall: two(tall) });
  let porch = false;
  plots.forEach((q, i) => {
    const { age, fate } = years[i], lot = (about: string) => luck(q.p[0].x, q.p[0].z, about); if ((q.kind !== 'house' && q.kind !== 'other') || !happened(age, lot('alders'), YARDS[fate])) return;
    const f = q.sides[q.front];
    // under the roof over the door, and out through it
    if (!porch && fate === 'green' && !shut.has(i) && f.L > 5) { const side = q.door > f.L / 2 ? -1 : 1, p = along(f, q.door + side * 1.95, 0.62); if (clear({ x: p.x, z: p.z }) && street(p, roads).d > 2) { put(p, 5.4); porch = true; } }
    const many = Math.round(GROUP[0] + (GROUP[1] - GROUP[0]) * lot('many')) + (fate === 'green' ? 1 : 0);
    // the first place beside or behind the house that has room for a group
    for (let k = 0; k < 8; k++) {
      const s = q.sides[(q.front + [1, 3, 0, 2][k % 4]) % q.sides.length], mid = along(s, s.L * luck(q.p[0].x + k, q.p[0].z, 'alder x'), 3.2 + 3.4 * luck(q.p[0].x + k, q.p[0].z, 'alder z')), was = out.length; if (!free(mid)) continue;
      for (let n = 0; n < many * 2 && out.length - was < many; n++) { const a = luck(mid.x + n, mid.z, 'turn') * Math.PI * 2, r = 0.4 + 2.4 * Math.sqrt(luck(mid.x + n, mid.z, 'off')), p = { x: mid.x + Math.cos(a) * r, z: mid.z + Math.sin(a) * r }; if (free(p)) put(p, 3 + 4 * luck(p.x, p.z, 'tall') * (1 - r / 5)); }
      if (out.length > was) break;
    }
  });
  // and one up through where the engine was, of the car nearest to a house that is grown over
  const green = plots.filter((_, i) => years[i].fate === 'green'), cars = items.filter((i) => isCar(i.kind) && !i.line && street(i, roads).d > 0.8).map((car) => ({ car, d: Math.min(...green.map((q) => sdPolygon(car, q.p))) })).sort((a, b) => a.d - b.d);
  if (cars[0]) { const { car } = cars[0], u = car.long * 0.33; put({ x: car.x + Math.cos(car.yaw) * u, z: car.z - Math.sin(car.yaw) * u }, 4.6); }
  return out;
}
