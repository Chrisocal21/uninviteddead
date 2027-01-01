/** Your camp: a circle round each campfire, there while it burns and, smaller, while its coals glow. Circles that touch are one camp. Pure rules, no drawing (`campingView.ts` draws them). */
import type { Pt } from '../land/valley/types';
import type { ItemId, Stack } from '../loot/loot';
import { CIRCLE, DRAWS, WOOD } from './numbers';

/** What you can burn. */
export type Wood = keyof typeof WOOD.burns;
export const WOODS = Object.keys(WOOD.burns) as Wood[];
export const isWood = (id: unknown): id is Wood => typeof id === 'string' && Object.hasOwn(WOOD.burns, id);
/** `until`: the hour its flames are out. `wood`: what was put on it, the newest last. `cold`: somebody put the coals out too. */
export type Burns = { until: number; wood?: Wood[]; cold?: true };
/** What is on it now, and for how many hours each piece burns yet. The oldest burns first. A fire nobody wrote this down for burns branches. */
export function woodOn(f: Burns, now: number): { id: Wood; left: number }[] {
  const on: { id: Wood; left: number }[] = []; let left = Math.max(0, f.until - now);
  for (let i = (f.wood?.length ?? 0) - 1; left > 1e-6; i--) { const id = f.wood?.[i] ?? 'branch', h = Math.min(left, WOOD.burns[id]); on.unshift({ id, left: h }); left -= h; }
  return on;
}
export const roomOn = (f: Burns, now: number) => woodOn(f, now).length < WOOD.slots;
/** One more piece. What burned down is forgotten. */
export function putWood(f: Burns, now: number, id: Wood) { f.wood = [...woodOn(f, now).map((w) => w.id), id]; f.until = Math.max(now, f.until) + WOOD.burns[id]; delete f.cold; }
/** You take the wood out: what has not burned much you get back, and the coals glow on. */
export function takeWood(f: Burns, now: number): Stack[] {
  const back = new Map<ItemId, number>(); for (const w of woodOn(f, now)) if (w.left >= WOOD.burns[w.id] * WOOD.whole) back.set(w.id, (back.get(w.id) ?? 0) + 1);
  f.until = now; delete f.wood; delete f.cold; return [...back].map(([id, n]) => ({ id, n }));
}
export type State = 'burns' | 'coals' | 'out';
export const stateOf = (f: Burns, now: number): State => (f.until > now ? 'burns' : !f.cold && now < f.until + CIRCLE.lasts ? 'coals' : 'out');
/** Hours until not even coals are left. */
export const glows = (f: Burns, now: number) => (stateOf(f, now) === 'out' ? 0 : f.until + CIRCLE.lasts - now);

export type Circle = Pt & { r: number };
export const circlesOf = (fires: readonly (Pt & Burns)[], now: number): Circle[] => fires.flatMap((f) => { const s = stateOf(f, now); return s === 'out' ? [] : [{ x: f.x, z: f.z, r: CIRCLE[s] }]; });
/** The camp somebody stands in: that circle, and every one that touches it, and so on. Empty outside of all of them. */
export function campAround(p: Pt, all: readonly Circle[]): Circle[] {
  const camp = all.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) <= c.r);
  for (let i = 0; i < camp.length; i++) for (const c of all) if (!camp.includes(c) && Math.hypot(c.x - camp[i].x, c.z - camp[i].z) <= c.r + camp[i].r) camp.push(c);
  return camp;
}
/** Is this spot inside of that camp? */
export const within = (p: Pt, camp: readonly Circle[]) => camp.some((c) => Math.hypot(c.x - p.x, c.z - p.z) <= c.r);
/** Is it so big that the dead see it at night? */
export const big = (f: Burns, now: number) => woodOn(f, now).length >= DRAWS.wood;
