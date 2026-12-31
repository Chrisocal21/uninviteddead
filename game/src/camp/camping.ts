/** A night outdoors: a campfire of your own, and cans on a string round your bedroll. Pure rules, no drawing (`campingView.ts` draws them). */
import type { Pt } from '../land/valley/types';
import { ITEMS, type ItemId, type Pack } from '../loot/loot';
import type { Ground, Roll } from './bedroll';

export type Need = Partial<Record<ItemId, number>>;
export const FIRE_NEEDS = { branch: 6, fiber: 2 } as const, CANS_NEED = { can: 2, fiber: 2 } as const;
const all = (n: Need) => Object.entries(n) as [ItemId, number][];
export const has = (p: Pack, n: Need) => all(n).every(([id, k]) => p.count(id) >= k);
/** "3 of 6 branches, 0 of 2 plant fiber". */
export const soFar = (p: Pack, n: Need) => all(n).map(([id, k]) => `${Math.min(p.count(id), k)} of ${k} ${ITEMS[id].name.toLowerCase()}`).join(', ');
/** Takes it all out of the pack, or nothing if there is not enough. */
export function pay(p: Pack, n: Need): boolean { if (!has(p, n)) return false; for (const [id, k] of all(n)) p.spend(id, k); return true; }

/** `until`: the hour since the game began at which it is out. */
export type Fire = { x: number; y: number; z: number; until: number };
/** How long it burns to begin with, how much one branch adds, and the most it holds (game hours). A night is nine and a half. */
export const BURNS = 6, BRANCH = 1.5, MOST = 12;
/** How many fires of yours there can be. The oldest one goes. */
export const FIRES = 12;
export const lit = (f: Fire, now: number) => f.until > now;
export const left = (f: Fire, now: number) => Math.max(0, f.until - now);
/** Where it would go in front of somebody, or why it cannot. */
export function pit(at: { x: number; z: number; yaw: number }, fires: Fire[], rolls: Roll[], g: Ground): Pt & { y: number } | string {
  const p = { x: at.x - Math.sin(at.yaw) * 1.4, z: at.z - Math.cos(at.yaw) * 1.4 }, y = g.floorAt(p.x, p.z), rim = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([x, z]) => g.floorAt(p.x + x, p.z + z));
  if (g.wet(p.x, p.z)) return 'It is too wet for a fire here';
  if (g.blocked(p.x, p.z, 0.45)) return 'No room for a fire here';
  if (Math.max(...rim) - Math.min(...rim) > 0.45) return 'The ground is too steep here';
  if (rolls.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < 1.5)) return 'Too close to your bedroll';
  if (fires.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 1.5)) return 'There is a fire here already';
  return { ...p, y };
}
export function kindle(fires: Fire[], at: Pt & { y: number }, now: number): Fire { const f = { x: at.x, y: at.y, z: at.z, until: now + BURNS }; fires.push(f); while (fires.length > FIRES) fires.shift(); return f; }
/** Would one more branch be of any use? */
export const hungry = (f: { until: number }, now: number) => Math.max(now, f.until) + BRANCH <= now + MOST;
export const feed = (f: { until: number }, now: number) => { f.until = Math.max(now, f.until) + BRANCH; };
export const fireBy = (fires: Fire[], at: { x: number; y: number; z: number }, reach = 1.7): Fire | null => fires.reduce<{ f: Fire | null; d: number }>((b, f) => { const d = Math.hypot(f.x - at.x, f.z - at.z); return d < b.d && Math.abs(f.y - at.y) < 1.2 ? { f, d } : b; }, { f: null, d: reach }).f;

/** How far out from the middle of the bedroll the string goes (m), and how many sticks hold it up. */
export const RING = 2.4, STICKS = 6;
export const sticks = (r: { x: number; z: number; yaw: number }): Pt[] => Array.from({ length: STICKS }, (_, i) => { const a = r.yaw + (i / STICKS) * Math.PI * 2; return { x: r.x + Math.cos(a) * RING, z: r.z + Math.sin(a) * RING }; });
/** Why no string can go round this one, or null. */
export function strung(r: Roll, g: Ground): string | null {
  if (r.cans) return 'There are cans round it already';
  for (const p of sticks(r)) { if (g.wet(p.x, p.z)) return 'It is too wet round your bedroll'; if (g.blocked(p.x, p.z, 0.1)) return 'No room for a string round your bedroll'; if (Math.abs(g.floorAt(p.x, p.z) - r.y) > 1.2) return 'The ground is too steep for a string here'; }
  return null;
}
/** Knows who steps over a string: each one rattles it once, until it is well clear again. */
export class Trips {
  private over = new WeakMap<object, Roll>();
  /** True when this one has just walked into it. */
  step(who: object, at: Pt, rolls: Roll[]): Roll | null {
    const was = this.over.get(who), r = rolls.find((k) => k.cans && Math.hypot(k.x - at.x, k.z - at.z) < RING) ?? null;
    if (was) { if (Math.hypot(was.x - at.x, was.z - at.z) > RING + 1) this.over.delete(who); return null; }
    if (r) this.over.set(who, r); return r;
  }
}
