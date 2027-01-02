/** Workbenches and big crates that stood in town all along, in a few shops and garages. Once per game, and then they are like any you put down yourself. Pure rules, no drawing. */
import { furn, spotAt, thingOf, type FurnId, type Placed } from '../build/furnish';
import type { Inside } from './inside';
import type { PlanName } from './plans';

/** What stands in which kind of building. */
export const STANDS_IN: Partial<Record<PlanName, readonly FurnId[]>> = { workshop: ['home_bench'], auto: ['home_bench'], hardware: ['big_crate'], feed: ['big_crate'], fire: ['home_bench', 'big_crate'] };
/** So much room to stand in front of it, and round a door (m). */
const FRONT = 0.9, DOOR = 1.1;
type Spot = { x: number; d: number; /** Which way it faces, in the building. */ u: number; v: number };
type Box_ = { x0: number; x1: number; d0: number; d1: number };
const hits = (a: Box_, b: Box_) => a.x0 < b.x1 && a.x1 > b.x0 && a.d0 < b.d1 && a.d1 > b.d0;

/** A place along a wall where this fits with its back to it, or null. `taken`: what stands there besides what the building came with. */
export function roomAlong(i: Inside, id: FurnId, taken: readonly Box_[] = []): (Spot & { box: Box_ }) | null {
  const { x0, x1, z0, z1, y1 } = furn(id), wide = x1 - x0, deep = z1 - z0, edge = 0.3;
  const full: Box_[] = [...i.blocks.filter((b) => !b.gone && b.y0 < y1 && b.y1 > 0.05), ...taken], doors: Box_[] = i.doors.map(({ d, hole }) => ({ x0: hole.from - 0.2, x1: hole.to + 0.2, d0: d - DOOR, d1: d + DOOR }));
  for (const [r, h] of [[i.roll, 2.5], [i.roll2, 2.5], [i.roll3, 2.5]] as const) if (r) doors.push({ x0: r.from, x1: r.to, d0: 0, d1: h });
  for (const q of i.inner ?? []) for (const h of q.holes) doors.push(q.along === 'x' ? { x0: h.from - 0.1, x1: h.to + 0.1, d0: q.at - DOOR, d1: q.at + DOOR } : { x0: q.at - DOOR, x1: q.at + DOOR, d0: h.from - 0.1, d1: h.to + 0.1 });
  const fits = (s: Spot) => {
    const along = Math.abs(s.v) > 0.5, hw = wide / 2, a = -deep / 2, own = (f: number): Box_ => { const to = deep / 2 + f; return along ? { x0: s.x - hw, x1: s.x + hw, d0: s.d + (s.v > 0 ? a : -to), d1: s.d + (s.v > 0 ? to : -a) } : { x0: s.x + (s.u > 0 ? a : -to), x1: s.x + (s.u > 0 ? to : -a), d0: s.d - hw, d1: s.d + hw }; };
    const box = own(0), room = own(FRONT); return box.x0 >= edge - 0.01 && box.d0 >= edge - 0.01 && box.x1 <= i.W - edge + 0.01 && box.d1 <= i.D - edge + 0.01 && !full.some((b) => hits(room, b)) && !doors.some((b) => hits(box, b)) ? box : null;
  };
  const spots: Spot[] = []; const back = deep / 2 + edge;
  for (let x = edge + wide / 2; x <= i.W - edge - wide / 2; x += 0.1) spots.push({ x, d: i.D - back, u: 0, v: -1 });
  for (let d = edge + wide / 2; d <= i.D - edge - wide / 2; d += 0.1) spots.push({ x: back, d, u: 1, v: 0 }, { x: i.W - back, d, u: -1, v: 0 });
  for (const s of spots) { const box = fits(s); if (box) return { ...s, box }; } return null;
}
/** All of them, each in its place. What does not fit anywhere is left out. */
export function foundThings(insides: readonly Inside[]): Placed[] {
  return insides.flatMap((i) => { const taken: Box_[] = []; return (STANDS_IN[i.plan] ?? []).flatMap((id): Placed[] => {
    const s = roomAlong(i, id, taken); if (!s) return []; const { x0, x1, z0, z1 } = furn(id); taken.push(s.box);
    const p = i.at(s.x, s.d), q = i.at(s.x + s.u, s.d + s.v), yaw = Math.atan2(q.x - p.x, q.z - p.z), off = spotAt({ x: 0, z: 0, yaw }, (x0 + x1) / 2, (z0 + z1) / 2), t = thingOf(id, { x: p.x - off.x, y: i.floor, z: p.z - off.z, yaw });
    if (t.more) t.more.due = -1; return [t];
  }); });
}
