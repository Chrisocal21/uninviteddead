/** Trees along the edge of the map, where it was bare and you looked out over the flat ground outside (Chris, Jan 1, 2027). They came last, so nothing that stood before moves for them. Pure, no drawing: the land plants them (`Layout.planted`). */
import { atLeast, boxOf, sdPolygon } from '../land/valley/geom';
import { toSegment } from '../land/valley/generate/places';
import { mulberry32 } from '../land/util/rng';
import type { Layout, Pt, Road } from '../land/valley/types';

type Side = 'N' | 'S' | 'W' | 'E';
/** The bare stretches of each side, from and to (x in the north and south, z in the west and east), counted on the real land: fewer than seven trees on 18 metres, and no lake. Where woods stand nothing is planted. */
const BARE: Record<Side, readonly (readonly [number, number])[]> = {
  N: [[-676, -580], [-572, -492], [-484, -420], [-380, -236], [-196, -164], [-108, -76], [-68, -36], [484, 572], [604, 644], [684, 772], [788, 940], [964, 980], [1124, 1164]],
  S: [[-732, -716], [-652, -524], [-92, -60], [156, 244], [404, 420], [676, 1020], [1036, 1052], [1140, 1188], [1196, 1212], [1236, 1252]],
  W: [[-740, -724], [-716, -684], [124, 348], [356, 756], [868, 1012], [1156, 1220], [1228, 1244]],
  E: [[628, 652], [668, 708], [820, 836], [860, 1068]],
};
/** How far in from the edge each row stands, and the bushes before them (m). */
const ROWS = [4.5, 10.5, 17], FRONT = 21.5;
/** Free beside a road: a narrow gap is all you see out through. And beside a house, a lot, or anything else people made (m). */
export const GAP = 2.4, AWAY = 4;
const at = (side: Side, half: number, along: number, out: number): Pt => (side === 'N' ? { x: along, z: -half + out } : side === 'S' ? { x: along, z: half - out } : side === 'W' ? { x: -half + out, z: along } : { x: half - out, z: along });
type Grown = NonNullable<Layout['planted']>[number];

/** `made`: the outlines of everything that stands or lies there. */
export function edgeTrees(size: number, roads: readonly Road[], made: readonly (readonly Pt[])[]): Grown[] {
  const half = size / 2, far = (p: Pt) => Math.max(Math.abs(p.x), Math.abs(p.z)) > half - 60, things = made.filter((m) => m.some(far)).map((p) => { const m = [...p]; return { m, box: boxOf(m) }; }), ways = roads.flatMap((r) => r.points.slice(1).map((b, i) => ({ a: r.points[i], b, half: r.half }))).filter((s) => far(s.a) || far(s.b));
  const free = (p: Pt, gap: number, away: number) => ways.every((s) => toSegment(p.x, p.z, s.a, s.b).d > s.half + gap) && things.every(({ m, box }) => atLeast(box, p.x, p.z) > away || sdPolygon(p, m) > away);
  const out: Grown[] = [];
  (Object.keys(BARE) as Side[]).forEach((side, k) => BARE[side].forEach(([from, to], n) => {
    const rnd = mulberry32(7300 + k * 101 + n * 7), stands: Pt[] = [], wood = (along: number) => Math.sin(along / 23 + k * 2.1) + Math.sin(along / 9.3 + n); // firs here, alders there
    ROWS.forEach((row, r) => {
      for (let u = from + rnd() * 4; u < to; u += 3.1 + 3.6 * rnd() * rnd() + (rnd() < 0.07 ? 3 : 0)) {
        const p = at(side, half, u + (r % 2) * 1.6, row + (rnd() - 0.5) * 5.4), young = rnd() < (r === 2 ? 0.5 : 0.22), leafy = wood(u) + (rnd() - 0.5) * 1.6 > 1.1, tall = rnd();
        if (!free(p, GAP, AWAY) || stands.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.3)) continue; stands.push(p);
        out.push({ ...p, grows: 'tree', tree: leafy ? 'alder' : rnd() < 0.26 ? 'pine' : 'spruce', young, size: leafy ? 0.75 + 0.35 * tall : young ? 0.9 + 0.5 * tall : 0.72 + 0.42 * tall });
      }
    });
    for (let u = from + rnd() * 5; u < to; u += 3.5 + 9 * rnd()) { const p = at(side, half, u, FRONT + (rnd() - 0.5) * 7); if (free(p, GAP - 1, 1.5) && stands.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 1.3)) out.push({ ...p, grows: rnd() < 0.72 ? 'bush' : 'fern', size: 0.9 + 0.6 * rnd() }); }
  }));
  return out;
}
/** Where somebody put something of their own near the edge, no tree of these stands on it: the trees came later than the save. */
export const ownAtEdge = (own: readonly Pt[], size: number, room = 3.5) => own.filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > size / 2 - 32).map((p) => ({ x0: p.x - room, x1: p.x + room, z0: p.z - room, z1: p.z + room, grass: true as const }));
