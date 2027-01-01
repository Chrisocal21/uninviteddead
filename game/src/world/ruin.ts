/** The buildings that are gone after the years: one in a street, burned down to its foundation and its chimney or come down on itself, and one that was never finished. Which ones they are, and what of them is solid: what you see is what you bump into, and the dead go by the same rule. Pure rules, no drawing (`ruinView.ts`). */
import type { Solid } from '../gun/cast';
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Road } from '../land/valley/types';
import { luck, since, type Years } from './age';
import type { Climb } from './climbs';
import type { Item } from './clutter';
import { ownSolids } from './own';
import { along, grown, street, type Plot } from './plots';
import { porchDown, porchSolid } from './tired';

/** `burned`: a ring of foundation, a chimney, ash and charred beams. `crushed`: the roof lies on what is left of the walls. `unbuilt`: a frame on a foundation. */
export type End = 'burned' | 'crushed' | 'unbuilt';
/** A street with fewer houses than this loses none. */
const LEAST = 5;
/** Ring and heap are this far from the next building (m). */
const ROOM = 2.4;
/** Only plain houses that nobody can go into, with four walls, on their own, and not where something else is told already. `skip`: the ones you can go into, and every shop. */
export function goneOf(plots: Plot[], roads: Road[], years: Years[], skip: ReadonlySet<number>, items: Item[]): Map<number, End> {
  const out = new Map<number, End>(), streets = new Map<Road, number[]>();
  plots.forEach((q, i) => { const { road } = street(along(q.sides[q.front], q.door, 1.2), roads); streets.set(road, [...(streets.get(road) ?? []), i]); });
  const lot = (i: number) => luck(plots[i].p[0].x, plots[i].p[0].z, 'gone'), size = (q: Plot) => q.sides[0].L * q.sides[1].L;
  const fits = (i: number) => { const q = plots[i]; return !skip.has(i) && q.kind === 'house' && q.roof !== 'flat' && q.sides.length === 4 && !q.blind.length && (years[i].fate === 'fallen' || years[i].fate === 'quiet') && since(years[i].age, 0.5) > 0.3 && size(q) > 45 && size(q) < 210 && Math.min(q.sides[0].L, q.sides[1].L) > 5.5 && !plots.some((o, k) => k !== i && Math.abs(o.p[0].x - q.p[0].x) < 60 && Math.abs(o.p[0].z - q.p[0].z) < 60 && (q.p.some((p) => sdPolygon(p, o.p) < ROOM) || o.p.some((p) => sdPolygon(p, q.p) < ROOM))); };
  const free = (i: number, how: End) => { const s = solidsOf(plots[i], how), all = [...s.walls, ...s.low.map((c) => c.points)]; return !items.some((it) => it.kind !== 'paper' && it.kind !== 'tire' && Math.abs(it.x - plots[i].p[0].x) < 40 && all.some((p) => sdPolygon(it, p) < 0.7 || it.points.some((v) => sdPolygon(v, p) < 0.45))); };
  let turn = 0; const left: number[] = [];
  for (const list of [...streets.values()].sort((a, b) => a[0] - b[0])) {
    if (list.filter((i) => plots[i].kind === 'house').length < LEAST) continue;
    const row = list.filter(fits).sort((a, b) => Number(years[b].fate === 'fallen') - Number(years[a].fate === 'fallen') || lot(a) - lot(b)), how: End = turn % 2 ? 'crushed' : 'burned', one = row.find((i) => free(i, how)); if (one !== undefined) { out.set(one, how); turn++; } left.push(...row.filter((i) => i !== one));
  }
  // one that was never finished, not next to one that is gone
  const far = (i: number) => Math.min(99, ...[...out.keys()].map((k) => Math.hypot(plots[k].p[0].x - plots[i].p[0].x, plots[k].p[0].z - plots[i].p[0].z)));
  const frame = left.filter((i) => plots[i].floors === 1 && far(i) > 32 && free(i, 'unbuilt')).sort((a, b) => lot(a) - lot(b))[0]; if (frame !== undefined) out.set(frame, 'unbuilt');
  return out;
}
/** The years of every building, with what is gone written into them. */
export function withGone(plots: Plot[], roads: Road[], years: Years[], skip: ReadonlySet<number>, items: Item[]): Years[] { for (const [i, gone] of goneOf(plots, roads, years, skip, items)) years[i].gone = gone; return years; }

/** How thick a foundation is, how far it stands up over the floor, and how high a frame is (m). */
export const RING = 0.24, UP = 0.3, FRAME = 2.5;
export type Stretch = { side: number; from: number; to: number };
/** The ways in: where the door was, and one more or two where the wall fell. All of them wide enough for you and for the dead. */
export function gapsOf(q: Plot, how: 'burned' | 'unbuilt'): Stretch[] {
  const { x, z } = q.p[0], gaps: Stretch[] = [{ side: q.front, from: q.door - 0.85, to: q.door + 0.85 }], back = (q.front + 2) % 4, b = q.sides[back].L, m = b * (0.3 + 0.4 * luck(x, z, 'gap')); gaps.push({ side: back, from: m - 0.9, to: m + 0.9 });
  if (how === 'burned') { const s = (q.front + (luck(x, z, 'gap side') < 0.5 ? 1 : 3)) % 4, L = q.sides[s].L, at = L * (0.25 + 0.5 * luck(x, z, 'gap at')); gaps.push({ side: s, from: at - 1.1, to: at + 1.1 }); }
  return gaps;
}
/** The ring round it, with the ways in left out. */
export function ringOf(q: Plot, how: 'burned' | 'unbuilt'): Stretch[] {
  const gaps = gapsOf(q, how); return q.sides.flatMap(({ L }, side) => { let at = 0; const out: Stretch[] = []; for (const g of gaps.filter((o) => o.side === side).sort((u, v) => u.from - v.from)) { if (g.from - at > 0.3) out.push({ side, from: at, to: g.from }); at = Math.max(at, g.to); } if (L - at > 0.3) out.push({ side, from: at, to: L }); return out; });
}
/** What stands in it or before it: its middle, how it is turned, how long, wide and high over the ground. */
export type Prop = { what: 'chimney' | 'stove' | 'boiler' | 'tub' | 'mixer' | 'stack' | 'beam'; x: number; z: number; yaw: number; long: number; wide: number; high: number };
export function propsOf(q: Plot, how: End): Prop[] {
  const s = q.sides[q.front], deep = q.sides[(q.front + 1) % 4].L, yaw = Math.atan2(-s.uz, s.ux), { x, z } = q.p[0], lot = (about: string) => luck(x, z, about), put = (what: Prop['what'], t: number, out: number, long: number, wide: number, high: number, turn = 0): Prop => ({ what, ...along(s, t, out), yaw: yaw + turn, long, wide, high }), way = q.door > s.L / 2 ? -1 : 1, side = (m: number) => Math.max(1.6, Math.min(s.L - 1.6, q.door + way * m)),
      /** Not in the way of who comes in. */
    clear = (p: Prop) => p.what === 'chimney' || gapsOf(q, 'burned').every((g) => [0.6, 1.6, 2.4].every((d) => { const o = along(q.sides[g.side], (g.from + g.to) / 2, -d); return Math.hypot(o.x - p.x, o.z - p.z) > p.long / 2 + 0.75; }));
  if (how === 'burned') return [put('chimney', side(2.6 + lot('chimney')), -deep * 0.5, 1.3, 0.8, 0), put('stove', side(-2.4), -deep * 0.7, 0.75, 0.65, 0.9, 0.3), put('boiler', side(2.6 + lot('chimney')) - way * 0.2, -deep * 0.5 + 1.35, 0.5, 0.5, 1.45), put('tub', side(-1.9), -deep * 0.32, 1.6, 0.75, 0.55, 1.2)].filter(clear);
  if (how === 'unbuilt') return [put('mixer', side(3.4), 2.3, 1.5, 0.9, 1.25, 0.5), put('beam', side(-3.1), 2.1, 2.6, 0.5, 0.8, -0.12), put('stack', side(4), -deep * 0.55, 3.2, 1, 0.55, 0.08)];
  return [];
}
const corner = (p: Prop): Pt[] => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: p.x + (i * p.long * c + j * p.wide * s) / 2, z: p.z + (-i * p.long * s + j * p.wide * c) / 2 })); };
/** What of it is in your way. `walls`: nobody gets up on them. `low`: you can climb on it; its height is over the floor of the house for the ring, and over the ground for the rest. */
export function solidsOf(q: Plot, how: End): { walls: Pt[][]; low: (Climb & { ground?: Pt })[] } {
  if (how === 'crushed') return { walls: [grown(q.p, 0.4) ?? q.p], low: [] };
  const strip = ({ side, from, to }: Stretch): Pt[] => { const s = q.sides[side]; return [along(s, from), along(s, to), along(s, to, -RING), along(s, from, -RING)]; }, ring = ringOf(q, how).map(strip), props = propsOf(q, how).map((p) => ({ points: corner(p), y0: q.low, y1: p.what === 'chimney' ? q.top + 9 : p.high, ...(p.what === 'chimney' ? {} : { ground: { x: p.x, z: p.z } }) }));
  return how === 'unbuilt' ? { walls: ring, low: props } : { walls: [], low: [...ring.map((points) => ({ points, y0: q.low, y1: q.floor + UP - 0.05 })), ...props] };
}

/** What stands on the plots nobody can go into. `walls` keep you out, `tops` can be climbed, `solids` stop a shot. `skip`: the ones you can go into. */
export function standing(plots: Plot[], years: Years[], skip: (i: number) => boolean, groundAt: (x: number, z: number) => number): { walls: Pt[][]; tops: Climb[]; solids: Solid[] } {
  const walls: Pt[][] = [], tops: Climb[] = [], solids: Solid[] = [];
  plots.forEach((q, i) => {
    if (skip(i)) return; const how = years[i]?.gone;
    const mine = how ? null : ownSolids(q); if (mine) { walls.push(...mine.walls); tops.push(...mine.tops); solids.push(...mine.tops, ...mine.walls.map((points, i) => ({ points, y0: q.low, y1: q.top + (i ? 5 : 1.5) }))); return; }
    if (!how) { walls.push(q.p); solids.push({ points: q.p, y0: q.low, y1: q.top + (q.roof === 'flat' ? 0 : 1.2) }); const down = porchDown(q, years[i], true); if (down) { const points = porchSolid(q, down); walls.push(points); solids.push({ points, y0: q.low, y1: q.floor + 1.5, wood: true }); } return; }
    const s = solidsOf(q, how), low = s.low.map(({ ground, ...c }) => (ground ? { ...c, y1: groundAt(ground.x, ground.z) + c.y1 } : c)); walls.push(...s.walls); tops.push(...low); solids.push(...low);
    // a shot goes between the studs of a frame, and not through its foundation
    solids.push(...s.walls.map((points) => ({ points, y0: q.low, y1: how === 'crushed' ? q.floor + 2.4 : q.floor + UP, wood: how === 'crushed' })));
  });
  return { walls, tops, solids };
}
