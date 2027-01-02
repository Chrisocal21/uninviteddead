/** The new start spot at the grocery store, and a car on the road: its way, how fast, and where it is at any moment. Pure rules, no drawing (`carsView.ts`, `createMovingCar`). x runs east, z south (m). */
import type { Pt, Road } from '../../land/valley/types';
import type { Look } from './models';

/** Where a new game begins, on the lot in front of the store's door. The other one stands beside you. */
export const STORE = { x: -1283.6, z: 460, yaw: -Math.PI / 4 } as const;
export const LEAVES: Look = { model: 'minivan', color: 'forest' };
/** Its wheels, before and behind its middle, and how big they are. */
const AXLE = 1.4, WHEEL = 0.315, HALF = { long: 2.35, wide: 0.92 };
/** How quick it gets away and brakes (m/s²), how hard it takes a bend, and how fast it goes on dirt and on the highway (m/s). */
const PULL = 1.7, BRAKE = 2.6, BEND = 2.3, DIRT = 10.5, HIGHWAY = 24;
/** It idles for a moment before it goes (s). */
const WAITS = 1.6;

/** A road's line, moved to its own right by so much, as one drives along it. */
const lane = (p: readonly Pt[], by: number): Pt[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: q.x - ((b.z - a.z) / d) * by, z: q.z + ((b.x - a.x) / d) * by }; });
const soft = (p: Pt[]): Pt[] => [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i]; return [{ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }]; }), p[p.length - 1]];
/** Off the lot, along the dirt road, up the link and east on the highway, one spot for every metre. `slow`: how far the dirt goes. */
export function wayOut(dirt: Road, link: Road, highway: Road, beyond: Road): { way: Pt[]; slow: number } {
  const east = (p: readonly Pt[]) => (p[0].x < p[p.length - 1].x ? [...p] : [...p].reverse()), turn = link.points.reduce((a, b) => (b.z < a.z ? b : a)), low = link.points.reduce((a, b) => (b.z > a.z ? b : a));
  const first = lane(east(dirt.points), 0.5).filter((p) => p.x > -1250 && p.x < low.x - 6), last = [...lane(east(highway.points), 2.4).filter((p) => p.x > turn.x + 22), ...lane(east(beyond.points), 2.4).slice(1)], up = [{ x: low.x + 0.9, z: low.z - 7 }, { x: turn.x + 0.5, z: turn.z + 8 }];
  let p: Pt[] = [{ x: -1279.6, z: 454.6 }, { x: -1272, z: 454.2 }, { x: -1262, z: 449.2 }, ...first, { x: low.x - 2.5, z: low.z - 0.2 }, ...up, { x: turn.x + 2.4, z: turn.z + 2.6 }, ...last]; const tip = up[1]; for (let i = 0; i < 3; i++) p = soft(p);
  const way: Pt[] = [p[0]]; let left = 1, slow = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b.x - a.x, b.z - a.z); let at = left; for (; at <= d; at += 1) way.push({ x: a.x + ((b.x - a.x) * at) / d, z: a.z + ((b.z - a.z) * at) / d }); left = at - d; if (!slow && b.x > low.x - 4 && b.z < tip.z) slow = way.length; }
  return { way, slow };
}
/** Which four roads those are, by where they run: the dirt road past the store, the link that comes down to it from the highway, and the highway in two pieces. */
export function wayOutOf(roads: readonly Road[]): [Road, Road, Road, Road] {
  const has = (x: number, z: number, kind: Road['kind'], but?: Road) => roads.filter((r) => r !== but && r.kind === kind).reduce((a, b) => (least(b, x, z) < least(a, x, z) ? b : a)), least = (r: Road, x: number, z: number) => Math.min(...r.points.map((p) => Math.hypot(p.x - x, p.z - z)));
  const dirt = has(-1289, 445, 'gravel'), link = has(-1157, 435, 'gravel', dirt), highway = has(-1102, 445, 'paved'); return [dirt, link, highway, has(-829, 492, 'paved', highway)];
}
/** As fast as it may go at every metre: never quicker than a bend allows, and it brakes before it. */
export function pace({ way, slow }: { way: readonly Pt[]; slow: number }): number[] {
  const v = way.map((p, i) => { const a = way[Math.max(0, i - 3)], b = way[Math.min(way.length - 1, i + 3)], t = Math.abs(Math.atan2((p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x), (p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z))), bend = t / 3; return Math.min(i < slow ? DIRT : HIGHWAY, bend > 1e-3 ? Math.sqrt(BEND / bend) : 99); });
  for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * BRAKE)); return v;
}
export type Pose = { x: number; z: number; yaw: number };
export class Leaving {
  /** So far along its way (m), how fast (m/s), and how far its wheels have turned. */
  gone = 0; speed = 0; rolled = 0; over = false; private waits = WAITS; private readonly most: number[]; private readonly way: readonly Pt[];
  constructor(readonly out: { way: readonly Pt[]; slow: number }) { this.way = out.way; this.most = pace(out); }
  private at(s: number): Pt { const i = Math.max(0, Math.min(this.way.length - 2, Math.floor(s))), a = this.way[i], b = this.way[i + 1], t = s - i; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; }
  get pose(): Pose { const s = this.gone, f = this.at(s + AXLE), b = this.at(s - AXLE); return { x: (f.x + b.x) / 2, z: (f.z + b.z) / 2, yaw: Math.atan2(-(f.z - b.z), f.x - b.x) }; }
  /** On dirt or gravel. */ get loose(): boolean { return this.gone < this.out.slow; }
  /** Where somebody is, seen from it: ahead, and to its right. */
  private seen(p: Pt) { const q = this.pose, dx = p.x - q.x, dz = p.z - q.z, c = Math.cos(q.yaw), s = Math.sin(q.yaw); return { ahead: dx * c - dz * s, right: dx * s + dz * c }; }
  /** One moment. It waits for whoever stands in its way. */
  update(dt: number, people: readonly Pt[] = []): void {
    if (this.over) return; if ((this.waits -= dt) > 0) return;
    const stop = people.some((p) => { const { ahead, right } = this.seen(p); return ahead > 0 && ahead < HALF.long + 2 + (this.speed * this.speed) / (2 * BRAKE) && Math.abs(right) < HALF.wide + 0.5; }), want = stop ? 0 : this.most[Math.min(this.most.length - 1, Math.floor(this.gone))];
    this.speed = want < this.speed ? Math.max(want, this.speed - BRAKE * 1.6 * dt) : Math.min(want, this.speed + PULL * dt); const d = this.speed * dt; this.gone += d; this.rolled += d / WHEEL; if (this.gone >= this.way.length - 4) this.over = true;
  }
  /** As it is after so long: for somebody who comes in later. */
  skip(seconds: number): void { for (let t = 0; t < seconds && !this.over; t += 0.1) this.update(0.1); }
  /** Out of its side, for somebody who walks into it. Null: they do not touch. */
  push(p: Pt, r: number): Pt | null {
    const { ahead, right } = this.seen(p), u = HALF.long + r - Math.abs(ahead), v = HALF.wide + r - Math.abs(right); if (u <= 0 || v <= 0) return null; const q = this.pose, c = Math.cos(q.yaw), s = Math.sin(q.yaw), a = u < v ? Math.sign(ahead || 1) * u : 0, b = u < v ? 0 : Math.sign(right || 1) * v; return { x: p.x + a * c + b * s, z: p.z - a * s + b * c };
  }
}
/** How loud it is, this far off (m): it fades for a long time. */
export const heard = (far: number) => Math.max(0, 1 - far / 230) ** 2;
