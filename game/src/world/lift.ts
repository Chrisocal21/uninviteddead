/** The auto shop's garage: the truck up on the lift, the big door that rolls up, and what both need to move: power. Chris (Dec 30, 2026): you walk at first, and the generator is the key. Pure rules, no drawing (`liftView.ts` draws it). */
import type { Pose } from '../car/car';
import type { Generator } from '../life/power';
import type { Pt } from '../land/valley/types';
import { THICK, type Block, type Hole, type Inside } from './inside';

/** How high the truck stands on it (m): somebody can walk under it, and it fits under the ceiling. How long the lift takes to come down, and the door to go up (s). */
export const UP = 1.43, LOWERS = 7, ROLLS = 6;
/** How far off a running generator can stand and still feed them (m), and how near you have to be to use them. */
export const FEEDS = 12, NEAR = 3.6;
/** How high the door has to be for somebody or something to fit under it: 0 shut to 1 up. */
export const CLEARS = 0.92;
/** The keys in a save, which two players share: the big door goes up, and the truck comes down. */
export const ROLLED = 'roll:auto', LOWERED = 'lift:auto';

export type Garage = { s: Inside; roll: Hole; /** The two posts. */ posts: Block[]; /** Between them. */ mid: Pt; /** Where a truck stands on it: nose to the street. */ pose: Pose; /** In the doorway, at the wall. */ way: Pt };
/** The garage among these buildings, if there is one. */
export function garageOf(rooms: Inside[]): Garage | null {
  const s = rooms.find((r) => r.plan === 'auto' && r.roll), posts = s?.blocks.filter((b) => b.fit === 'lift') ?? []; if (!s?.roll || posts.length !== 2) return null;
  const [a, b] = [...posts].sort((p, q) => p.x0 - q.x0), x = (a.x1 + b.x0) / 2, d = (a.d0 + a.d1) / 2, mid = s.at(x, d), out = s.at(x, d - 1);
  return { s, roll: s.roll, posts, mid, pose: { ...mid, yaw: Math.atan2(out.x - mid.x, out.z - mid.z) }, way: s.at((s.roll.from + s.roll.to) / 2, 0) };
}
/** Does this generator feed something here? */
export const feeds = (g: Generator | null, at: Pt) => !!g && g.on && !g.held && Math.hypot(g.x - at.x, g.z - at.z) < FEEDS;
/** How high the truck is, and how far up the door is, `dt` seconds later. */
export const lowered = (up: number, dt: number) => Math.max(0, up - (UP / LOWERS) * dt);
export const rolled = (k: number, open: boolean, dt: number) => (open ? Math.min(1, k + dt / ROLLS) : Math.max(0, k - dt / ROLLS));
/** Is somebody or something with this radius in the doorway, or under the truck? */
export const inWay = ({ s, roll }: Garage, p: Pt, r = 0.4) => { const q = s.into(p.x, p.z); return q.x > roll.from - r && q.x < roll.to + r && q.d > -r && q.d < THICK + r; };
export const under = ({ pose }: Garage, p: Pt, r = 0.3) => { const x = p.x - pose.x, z = p.z - pose.z, ahead = x * Math.sin(pose.yaw) + z * Math.cos(pose.yaw), left = x * Math.cos(pose.yaw) - z * Math.sin(pose.yaw); return Math.abs(ahead) < 2.8 + r && Math.abs(left) < 1 + r; };
/** The big door as something solid, as far down as it is. Null once it is out of the way. */
export function shutter({ s, roll }: Garage, k: number) {
  if (k >= CLEARS) return null; const d0 = 0.08, d1 = THICK;
  return { points: [s.at(roll.from, d0), s.at(roll.to, d0), s.at(roll.to, d1), s.at(roll.from, d1)], y0: s.floor + (roll.y1 - 0) * k, y1: s.floor + roll.y1, wood: false };
}
/** What you stand before, looking at it: the lift (a post, or the truck on it) or the door. */
export function facedAt(g: Garage, me: Pt & { y: number; yaw: number }): 'lift' | 'door' | null {
  if (Math.abs(me.y - g.s.floor) > 1) return null; const p = g.s.into(me.x, me.z), q = g.s.into(me.x - Math.sin(me.yaw), me.z - Math.cos(me.yaw)), fx = q.x - p.x, fd = q.d - p.d;
  const looks = (x: number, d: number, reach: number) => { const dx = x - p.x, dd = d - p.d, far = Math.hypot(dx, dd); return far < reach && (far < 0.5 || (dx * fx + dd * fd) / far > 0.75); };
  const nearX = Math.min(g.roll.to, Math.max(g.roll.from, p.x)); if (looks(nearX, 0.1, 2.2)) return 'door';
  return g.posts.some((b) => looks((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2, NEAR)) || (looks(g.s.into(g.mid.x, g.mid.z).x, g.s.into(g.mid.x, g.mid.z).d, NEAR)) ? 'lift' : null;
}
