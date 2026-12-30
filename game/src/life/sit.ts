/** Sitting down: what there is to sit on, in the town's rooms and among what you placed yourself, and how you sit on it. Pure rules, no drawing. */
import { FURN_IDS, furn, type Placed } from '../build/furnish';
import type { Block, Inside } from '../world/inside';

type Pt = { x: number; z: number };
/** `y`: the top of the seat. `yaw`: the way you look when you sit down. */
export type Seat = { x: number; y: number; z: number; yaw: number };
/** Your eyes over the seat (m). */
export const SAT_EYE = 0.78;
/** How high the seat is over the floor (m), for what has a back to it. */
const HIGH: Partial<Record<Block['what'], number>> = { sofa: 0.44, armchair: 0.44, seat: 0.46, chair: 0.4, toilet: 0.42, bed: 0.55 };
/** The things that are seats, from the same list you build from. */
const SEATS = new Set(FURN_IDS.filter((id) => furn(id).does === 'seat').flatMap((id) => furn(id).of ?? []));
/** From an edge to where you sit (m). */
const EDGE = 0.32;
const within = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

/** The top of the seat over the floor (m), or null: nothing to sit on. */
export function seatHigh(b: Block): number | null {
  if (b.gone) return null; const high = HIGH[b.what]; if (high !== undefined) return b.y0 + Math.min(high, b.y1 - b.y0);
  if (b.what === 'stool' || (b.what === 'bench' && b.y1 - b.y0 < 0.6)) return b.y1; // a workbench is no bench
  if (b.what === 'fitting') return b.fit === 'seats' ? b.y0 + 0.45 : null;
  return b.what === 'thing' && b.thing && SEATS.has(b.thing) ? b.y0 + Math.min(0.46, b.y1 - b.y0) : null;
}

/** Where you sit, in a box from its middle: `u` across and `v` towards its front, with half its size each way. You sit down where you stand, and on a bed on the side you came from. */
function onto(u: number, v: number, U: number, V: number, bed: boolean): { u: number; v: number; /** Which way you look: over its front, or over one of its sides. */ out: 'front' | 'left' | 'right' } {
  if (!bed) return { u: within(u, -U + EDGE, U - EDGE), v: V > 0.6 ? V - 0.55 : 0, out: 'front' };
  if (v - V > Math.abs(u) - U) return { u: within(u, -U + EDGE, U - EDGE), v: V - EDGE, out: 'front' };
  return { u: Math.sign(u || 1) * Math.max(0, U - EDGE), v: within(v, -V + 0.6, V - EDGE), out: u > 0 ? 'right' : 'left' };
}
const TURN = { front: 0, right: Math.PI / 2, left: -Math.PI / 2 };
/** Turned so that the numbers stay small. */
const tidy = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Down on something in one of the town's rooms. */
export function seatIn(s: Inside, b: Block, you: Pt): Seat | null {
  const high = seatHigh(b); if (high === null) return null;
  const to = b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-'), [fx, fd] = to === 'x+' ? [1, 0] : to === 'x-' ? [-1, 0] : to === 'd+' ? [0, 1] : [0, -1], [rx, rd] = [-fd, fx]; // out of its front, and to one side of it
  const mx = (b.x0 + b.x1) / 2, md = (b.d0 + b.d1) / 2, p = s.into(you.x, you.z), X = (b.x1 - b.x0) / 2, D = (b.d1 - b.d0) / 2, V = Math.abs(fx) * X + Math.abs(fd) * D, U = Math.abs(rx) * X + Math.abs(rd) * D;
  const { u, v, out } = onto((p.x - mx) * rx + (p.d - md) * rd, (p.x - mx) * fx + (p.d - md) * fd, U, V, b.what === 'bed'), x = mx + rx * u + fx * v, d = md + rd * u + fd * v, side = out === 'left' ? -1 : 1, [ox, od] = out === 'front' ? [fx, fd] : [rx * side, rd * side];
  const at = s.at(x, d), on = s.at(x + ox, d + od); return { x: at.x, z: at.z, y: s.floor + high, yaw: Math.atan2(at.x - on.x, at.z - on.z) };
}

/** Down on something you placed. */
export function seatOn(p: Placed, you: Pt): Seat | null {
  const q = furn(p.id), bed = q.does === 'bed'; if (q.does !== 'seat' && !bed) return null;
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = you.x - p.x, dz = you.z - p.z, mu = (q.x0 + q.x1) / 2, mv = (q.z0 + q.z1) / 2, high = q.y1 - q.y0;
  const o = onto(dx * c - dz * s - mu, dx * s + dz * c - mv, (q.x1 - q.x0) / 2, (q.z1 - q.z0) / 2, bed), u = o.u + mu, v = o.v + mv;
  return { x: p.x + u * c + v * s, z: p.z - u * s + v * c, y: p.y + Math.min(bed ? 0.5 : 0.46, high), yaw: tidy(p.yaw + TURN[o.out] + Math.PI) };
}
