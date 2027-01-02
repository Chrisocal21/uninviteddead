/** Your camp: a circle round each campfire, there while it burns and, smaller, while its coals glow. Circles that touch are one camp. Pure rules, no drawing (`campingView.ts` draws them). */
import type { Pt } from '../land/valley/types';
import type { ItemId, Stack } from '../loot/loot';
import { COALS, DRAWS, RING, WIDEST, WOOD, YARD } from './numbers';
import { sdPolygon } from '../land/valley/geom';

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
export const stateOf = (f: Burns, now: number): State => (f.until > now ? 'burns' : !f.cold && now < f.until + COALS.lasts ? 'coals' : 'out');
/** Hours until not even coals are left. */
export const glows = (f: Burns, now: number) => (stateOf(f, now) === 'out' ? 0 : f.until + COALS.lasts - now);

export type Circle = Pt & { r: number };
/** The ring that just fits round a house, or null if that is too wide to be one. */
export function roundHouse(points: readonly Pt[]): Circle | null {
  let x = 0, z = 0, r = Infinity; const far = (a: number, b: number) => Math.max(...points.map((p) => Math.hypot(p.x - a, p.z - b)));
  for (const a of points) for (const b of points) { const u = (a.x + b.x) / 2, v = (a.z + b.z) / 2, d = far(u, v); if (d < r) { x = u; z = v; r = d; } } // the middle between two of its corners: right for anything square, and near enough for the rest
  return r * 2 > WIDEST ? null : { x, z, r: r + RING.yard };
}
/** The house whose yard this is, or null. */
export function yardOf<H extends readonly Pt[]>(p: Pt, houses: Iterable<H>): H | null { let best: H | null = null, near = YARD; for (const h of houses) { if (Math.hypot(h[0].x - p.x, h[0].z - p.z) > 60) continue; const d = sdPolygon(p, h as unknown as Pt[]); if (d <= near) { near = d; best = h; } } return best; }
/** The ring of something that stands here: round the house it belongs to, or round itself. */
const ringAt = (p: Pt & { y?: number }, houses: Iterable<readonly Pt[]>, open: number, least = 0): Ring => { const h = yardOf(p, houses), c = h && roundHouse(h); return c ? { x: c.x, z: c.z, r: Math.max(c.r, least) } : { x: p.x, z: p.z, r: open, ...(p.y === undefined ? {} : { y: p.y }) }; };
export type Ring = Circle & { /** The height of what makes it, unless it goes round a house. */ y?: number; /** Only coals are left of the fire that makes it. */ coals?: true; /** A workbench makes it: this is a home. */ home?: true };
/** Every ring there is. At a house the coals cover as much as the fire did. */
export const ringsOf = (fires: readonly (Pt & Burns)[], benches: readonly Pt[], houses: readonly (readonly Pt[])[], now: number): Ring[] => [
  ...benches.map((b): Ring => ({ ...ringAt(b, houses, RING.bench / 2, RING.bench / 2), home: true })),
  ...fires.flatMap((f): Ring[] => { const s = stateOf(f, now); return s === 'out' ? [] : [{ ...ringAt(f, houses, (s === 'coals' ? RING.coals : RING.open) / 2), ...(s === 'coals' ? { coals: true as const } : {}) }]; }),
];
/** The camp somebody stands in: that circle, and every one that touches it, and so on. Empty outside of all of them. */
export function campAround<C extends Circle>(p: Pt, all: readonly C[]): C[] {
  const camp = all.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) <= c.r);
  for (let i = 0; i < camp.length; i++) for (const c of all) if (!camp.includes(c) && Math.hypot(c.x - camp[i].x, c.z - camp[i].z) <= c.r + camp[i].r) camp.push(c);
  return camp;
}
/** Is this spot inside of that camp? */
export const within = (p: Pt, camp: readonly Circle[]) => camp.some((c) => Math.hypot(c.x - p.x, c.z - p.z) <= c.r);
/** Is it so big that the dead see it at night? */
export const big = (f: Burns, now: number) => woodOn(f, now).length >= DRAWS.wood;
