/** Where a pan, a pot or a patty stands on each kind of fire. Nothing stands in the middle, right over the flames: there are four places round the sides, as on a stove. Pure rules. */
import type { ItemId } from '../loot/loot';
import { RECIPES, type Dish, type Recipe, type RecipeId, type Where } from './recipes';

/** `bare`: a fire on the ground and nothing over it. One pan sits right in the embers at its edge. `ring`: the same with a grate over it. `camp`: the same, with somebody's pan still on it. `tripod`: a pot hangs over it, and the grate is under that. `barrel`: a grate over its rim. `stove`: two plates. */
export type HobKind = 'bare' | 'ring' | 'camp' | 'tripod' | 'barrel' | 'stove';
/** The hook of a tripod counts as a place too, and only a pot hangs there. */
export const HOOK = 4;
/** `out`: how far the four are from the middle (m). `size`: how big pans are there, against the usual one. `top`: how high they stand over the foot of the fire. `grate`: how high the grate itself lies, and its size. */
type Hob = { out: number; size: number; top: number; grate: { at: number; size: number } | null };
export const HOBS: Record<HobKind, Hob> = {
  bare: { out: 0.185, size: 1, top: 0.165, grate: null }, ring: { out: 0.195, size: 0.88, top: 0.276, grate: { at: 0.2, size: 0.95 } }, camp: { out: 0.195, size: 0.88, top: 0.28, grate: null }, tripod: { out: 0.195, size: 0.88, top: 0.276, grate: { at: 0.2, size: 0.95 } },
  barrel: { out: 0.16, size: 0.78, top: 0.925, grate: { at: 0.857, size: 0.85 } }, stove: { out: 0, size: 0.85, top: 0.708, grate: null },
};
/** How high a pot hangs from its hook (m). */
export const HANGS = 0.48;
/** The places a dish can have there. */
export function placesFor(kind: HobKind, where: Where): number[] { return kind === 'bare' ? (where === 'pot' ? [] : [0]) : kind === 'stove' ? [0, 1] : kind === 'tripod' && where === 'pot' ? [HOOK] : kind === 'camp' && where !== 'fire' ? [1, 2, 3] : [0, 1, 2, 3]; }
/** Where one is: `u` to its right, `v` to its front, `y` up from its foot. `turn`: which way a handle points, always away from the fire. */
export function placeAt(kind: HobKind, place: number): { u: number; v: number; y: number; turn: number } {
  const { out, top } = HOBS[kind]; if (place === HOOK) return { u: 0, v: 0, y: HANGS, turn: 0.4 };
  if (kind === 'stove') return { u: place ? 0.13 : -0.13, v: 0.11, y: top, turn: place ? -0.75 : -Math.PI + 0.75 };
  const a = Math.PI / 4 + (place * Math.PI) / 2; return { u: out * Math.cos(a), v: out * Math.sin(a), y: top, turn: -a };
}
/** What lies straight on the grate elsewhere needs a pan here. */
export const inPan = (kind: HobKind): boolean => kind === 'stove' || kind === 'bare';
/** What you have to bring for it: at your own fires the pans and pots are your own. A stove, and the fires other people left, have theirs. */
export const ironFor = (kind: HobKind, id: RecipeId): ItemId | null => { const { where } = RECIPES[id]; return kind === 'stove' || kind === 'camp' || kind === 'tripod' ? null : where === 'pot' ? 'cookpot' : where === 'fire' || inPan(kind) ? 'skillet' : null; };
/** The same on the map. */
export const placeOn = (f: { x: number; y: number; z: number; yaw: number }, kind: HobKind, place: number): { x: number; y: number; z: number } => { const { u, v, y } = placeAt(kind, place), c = Math.cos(f.yaw), s = Math.sin(f.yaw); return { x: f.x + u * c + v * s, y: f.y + y, z: f.z - u * s + v * c }; };
/** All that is over this fire. */
export const dishesAt = (all: readonly Dish[], f: { x: number; z: number } | null): Dish[] => (f ? all.filter((d) => Math.hypot(d.x - f.x, d.z - f.z) < 0.6) : []);
/** The places where nothing stands yet. */
export const freeOn = (all: readonly Dish[], f: { x: number; z: number }, kind: HobKind, where: Where): number[] => { const taken = dishesAt(all, f).flatMap((d) => slotsOf(d, kind)); return placesFor(kind, where).filter((i) => !taken.includes(i)); };
/** The places it takes: a leg, a rack of ribs or a whole rabbit lies across two on a grate. In a pan it is one. */
export const slotsOf = (d: Pick<Dish, 'id' | 'slot'>, kind: HobKind): number[] => (d.slot === undefined ? [] : (RECIPES[d.id] as Recipe).wide && !inPan(kind) ? [d.slot, d.slot + 1] : [d.slot]);
/** Too big for a pan. */
export const needsGrate = (id: RecipeId): boolean => !!(RECIPES[id] as Recipe).grated;
/** The same for this dish: one that lies across two places needs both, side by side, and what is too big for a pan needs a grate. */
export const freeFor = (all: readonly Dish[], f: { x: number; z: number }, kind: HobKind, id: RecipeId): number[] => { const { where, wide, grated } = RECIPES[id] as Recipe, free = grated && inPan(kind) ? [] : freeOn(all, f, kind, where); return wide && !inPan(kind) ? free.filter((i) => i % 2 === 0 && free.includes(i + 1)) : free; };
/** The one of these you look at: the nearest to where your eyes go, and never one behind you. */
export function lookedAt(eye: { x: number; y: number; z: number }, way: { x: number; y: number; z: number }, spots: readonly { x: number; y: number; z: number }[], within = 0.2): number {
  let best = -1, least = within; spots.forEach((s, i) => { const x = s.x - eye.x, y = s.y - eye.y, z = s.z - eye.z, t = x * way.x + y * way.y + z * way.z; if (t <= 0) return; const off = Math.hypot(x - way.x * t, y - way.y * t, z - way.z * t); if (off < least) { least = off; best = i; } }); return best;
}
